import type Anthropic from "@anthropic-ai/sdk";
import type { IdServicio } from "@/lib/servicios";
import type { EventoAsistente } from "./tipos";

// Modo demostración: solo en desarrollo y sin ANTHROPIC_API_KEY.
// Respuestas de ejemplo, escritas a mano, para ver el chat completo (preguntas, precio aproximado y solicitud)
// sin gastar en la API. No es la inteligencia artificial: no entiende lo que escribes, solo sigue un guion.

function servicioProbable(texto: string): IdServicio {
  const t = texto.toLowerCase();
  if (/\bapps?\b|aplicaci|play store|iphone|android/.test(t)) return "apps";
  if (/computador|equipo|lent|virus|format|portátil|portatil/.test(t)) return "mantenimiento";
  if (/inventario|excel|automati|citas|pedidos|reporte/.test(t)) return "automatizacion";
  return "paginas-web";
}

const guion: Record<IdServicio, [string, string, string]> = {
  "paginas-web": [
    "¡Claro que sí! Para entenderte mejor: ¿a qué se dedica tu negocio y qué te gustaría que la gente pudiera hacer en tu página?",
    "Perfecto. ¿Ya tienes un dominio, como tunegocio.com, y un logo? Y si quieres, cuéntame más o menos cuánto piensas invertir.",
    "Con eso Andrés ya puede prepararte la propuesta. Como referencia, una página de empresa de 4 a 8 secciones suele estar entre $700.000 y $1.200.000, con 5 meses de soporte gratis y todo a tu nombre; el valor exacto llega en la propuesta. Revisa tu solicitud y envíala cuando quieras.",
  ],
  apps: [
    "¡Buena idea! Cuéntame: ¿para qué sería la app y quién la usaría, tus clientes o tu equipo?",
    "Entiendo. ¿La necesitas para Android, iPhone o ambos? ¿Y hay alguna fecha que te importe?",
    "Listo. Como referencia, una app sencilla suele estar entre $8.000.000 y $20.000.000, y con usuarios o pagos entre $20.000.000 y $45.000.000; el valor exacto llega en la propuesta. Revisa tu solicitud y envíala cuando quieras.",
  ],
  mantenimiento: [
    "Te ayudo con eso. ¿Cuántos computadores son y qué notas: lentitud, ruido, errores al prender?",
    "Gracias. ¿Tienen información importante que haya que respaldar antes de revisarlos?",
    "Listo. Como referencia, un mantenimiento preventivo suele estar entre $50.000 y $90.000 por equipo, a domicilio, con respaldo de tu información y garantía de 30 días; el valor exacto llega en la propuesta. Revisa tu solicitud y envíala cuando quieras.",
  ],
  automatizacion: [
    "¡Eso se puede automatizar! ¿Cómo lo llevas hoy: en Excel, en cuaderno o en otro programa?",
    "Entiendo. ¿Cuántas personas lo usan y qué es lo que más tiempo te quita de ese proceso?",
    "Listo. Como referencia, automatizar un proceso suele estar entre $1.200.000 y $3.000.000, con 5 meses de soporte gratis; el valor exacto llega en la propuesta. Revisa tu solicitud y envíala cuando quieras.",
  ],
};

const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function conversacionDeDemostracion(mensajes: Anthropic.Beta.BetaMessageParam[]) {
  const delCliente = mensajes.filter((m) => m.role === "user").map((m) => String(m.content));
  // El servicio se adivina con el primer mensaje, que es donde la persona dice qué quiere
  const servicio = servicioProbable(delCliente[0] ?? "");
  const turno = delCliente.length - 1;
  const respuesta =
    turno < 2 ? guion[servicio][turno] : turno === 2 ? guion[servicio][2] : "Si quieres cambiar algo de tu solicitud, edítala en el cuadro antes de enviarla.";
  const codificador = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    async start(control) {
      const enviar = (e: EventoAsistente) => control.enqueue(codificador.encode(JSON.stringify(e) + "\n"));
      enviar({ tipo: "demo" });
      await pausa(600);
      for (const palabra of respuesta.split(/(?<= )/)) {
        enviar({ tipo: "texto", texto: palabra });
        await pausa(35);
      }
      if (turno === 2) {
        const resumen = delCliente.map((t) => `- ${t}`).join("\n");
        enviar({ tipo: "borrador", servicio, resumen: `El cliente contó en el chat:\n${resumen}` });
      }
      enviar({ tipo: "fin" });
      control.close();
    },
  });
}
