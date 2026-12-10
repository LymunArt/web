import Anthropic from "@anthropic-ai/sdk";
import type { NextRequest } from "next/server";
import { conversacionDeDemostracion } from "@/lib/asistente/demostracion";
import { INSTRUCCIONES } from "@/lib/asistente/instrucciones";
import { LIMITES, type EventoAsistente, type MensajeChat } from "@/lib/asistente/tipos";
import { servicios, type IdServicio } from "@/lib/servicios";

// El Asistente LymunArt. El navegador manda la conversación completa y recibe la respuesta por partes
// (una línea JSON por evento) para mostrarla mientras se escribe.
// La llave de la API vive solo en el servidor (ANTHROPIC_API_KEY en Vercel), nunca en el navegador.

export const maxDuration = 60;

const MODELO = "claude-opus-5-5";
const idsServicio = servicios.map((s) => s.id) as IdServicio[];

const herramientas: Anthropic.Beta.BetaTool[] = [
  {
    name: "preparar_solicitud",
    description:
      "Prepara la solicitud de servicio con lo que la persona contó, para que la revise y la envíe a LymunArt. Úsala cuando ya entiendas la necesidad o cuando la persona pida enviarla.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        servicio: { type: "string", enum: idsServicio, description: "El id del servicio que mejor encaja." },
        resumen: { type: "string", description: "Lo que LymunArt necesita saber para la propuesta, en frases cortas y en tercera persona." },
      },
      required: ["servicio", "resumen"],
      additionalProperties: false,
    },
  },
];

// Límite por visitante: cuenta mensajes por dirección IP en la memoria del servidor.
// Es un freno básico contra el abuso; el tope real de gasto se pone en la consola de Anthropic.
const usoPorIp = new Map<string, { dia: string; mensajes: number }>();

function dentroDelLimite(ip: string) {
  const dia = new Date().toISOString().slice(0, 10);
  if (usoPorIp.size > 5000) usoPorIp.clear();
  const uso = usoPorIp.get(ip);
  if (!uso || uso.dia !== dia) {
    usoPorIp.set(ip, { dia, mensajes: 1 });
    return true;
  }
  uso.mensajes += 1;
  return uso.mensajes <= LIMITES.mensajesPorDia;
}

// Revisa lo que llega del navegador: nadie puede mandar instrucciones de sistema ni conversaciones gigantes.
function leerConversacion(cuerpo: unknown): Anthropic.Beta.BetaMessageParam[] | null {
  const mensajes = (cuerpo as { mensajes?: unknown })?.mensajes;
  if (!Array.isArray(mensajes) || mensajes.length === 0) return null;
  if (mensajes.length > LIMITES.mensajesPorConversacion * 2) return null;
  const salida: Anthropic.Beta.BetaMessageParam[] = [];
  for (const [i, m] of (mensajes as MensajeChat[]).entries()) {
    const rol = i % 2 === 0 ? "tu" : "asistente";
    if (m?.rol !== rol || typeof m.texto !== "string") return null;
    const texto = m.texto.trim();
    if (!texto || texto.length > (rol === "tu" ? LIMITES.caracteresPorMensaje : 6000)) return null;
    salida.push({ role: rol === "tu" ? "user" : "assistant", content: texto });
  }
  return salida.at(-1)?.role === "user" ? salida : null;
}

function borradorValido(entrada: unknown): { servicio: IdServicio; resumen: string } | null {
  const { servicio, resumen } = (entrada ?? {}) as { servicio?: unknown; resumen?: unknown };
  if (typeof servicio !== "string" || !idsServicio.includes(servicio as IdServicio)) return null;
  if (typeof resumen !== "string" || !resumen.trim()) return null;
  return { servicio: servicio as IdServicio, resumen: resumen.trim().slice(0, 4000) };
}

const respuestaError = (mensaje: string, estado: number) =>
  Response.json({ error: mensaje }, { status: estado, headers: { "Cache-Control": "no-store" } });

export async function POST(request: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    // En tu computador, sin llave: respuestas de ejemplo para ver cómo funciona el chat. En la web real nunca.
    if (process.env.NODE_ENV === "development") {
      const mensajes = leerConversacion(await request.json().catch(() => null));
      if (!mensajes) return respuestaError("No pudimos leer tu mensaje.", 400);
      return new Response(conversacionDeDemostracion(mensajes), {
        headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
      });
    }
    return respuestaError("El asistente todavía no está conectado.", 503);
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!dentroDelLimite(ip)) {
    return respuestaError("Por hoy llegaste al límite de mensajes del asistente. Vuelve mañana o entra a tu cuenta para pedir el servicio.", 429);
  }

  const mensajes = leerConversacion(await request.json().catch(() => null));
  if (!mensajes) return respuestaError("No pudimos leer tu mensaje. Recarga la página e inténtalo otra vez.", 400);

  const cliente = new Anthropic();
  const codificador = new TextEncoder();

  const cuerpo = new ReadableStream<Uint8Array>({
    async start(control) {
      const enviar = (evento: EventoAsistente) => {
        // Si la persona cerró la página, el canal ya no acepta más partes
        try {
          control.enqueue(codificador.encode(JSON.stringify(evento) + "\n"));
        } catch {}
      };
      try {
        const stream = cliente.beta.messages.stream(
          {
            model: MODELO,
            max_tokens: 8000,
            // Conversación de chat: poco razonamiento, respuestas rápidas
            output_config: { effort: "low" },
            // Si el modelo declina por sus filtros de seguridad, la API reintenta sola con otro modelo
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
            cache_control: { type: "ephemeral" },
            system: INSTRUCCIONES,
            tools: herramientas,
            messages: mensajes,
          },
          { signal: request.signal },
        );

        stream.on("text", (texto) => enviar({ tipo: "texto", texto }));
        const final = await stream.finalMessage();

        if (final.stop_reason === "refusal") {
          enviar({ tipo: "error", mensaje: "No puedo ayudarte con eso. Cuéntame qué necesitas para tu negocio." });
        } else if (final.stop_reason === "tool_use") {
          const uso = final.content.find((b) => b.type === "tool_use" && b.name === "preparar_solicitud");
          const borrador = uso && uso.type === "tool_use" ? borradorValido(uso.input) : null;
          if (borrador) enviar({ tipo: "borrador", ...borrador });
          else enviar({ tipo: "error", mensaje: "No pude preparar tu solicitud. Pídemelo otra vez." });
        }
        enviar({ tipo: "fin" });
      } catch (error) {
        if (!request.signal.aborted) {
          const mensaje =
            error instanceof Anthropic.RateLimitError || error instanceof Anthropic.InternalServerError
              ? "El asistente está muy ocupado. Inténtalo otra vez en un momento."
              : "El asistente no pudo responder. Inténtalo otra vez en un momento.";
          if (!(error instanceof Anthropic.RateLimitError)) console.error("Asistente:", error);
          enviar({ tipo: "error", mensaje });
        }
      } finally {
        try {
          control.close();
        } catch {}
      }
    },
  });

  return new Response(cuerpo, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
