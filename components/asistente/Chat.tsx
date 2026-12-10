"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { AreaTexto, CompletarPerfil, Entrar, errorDe, Fallo, useSesion } from "@/components/cuenta/Comun";
import { Boton } from "@/components/finanzas/Ui";
import { guardarPendiente } from "@/lib/asistente/pendiente";
import { LIMITES, type Borrador, type EventoAsistente, type MensajeChat } from "@/lib/asistente/tipos";
import { leerPerfil, nombreServicio, pedir } from "@/lib/portal";

// El chat del Asistente LymunArt. La conversación se guarda en este navegador para que no se pierda
// si la persona sale a abrir el enlace de su correo y vuelve para enviar la solicitud.

type Mensaje = MensajeChat & { nota?: string };
type Guardado = { mensajes: Mensaje[]; borrador: Borrador | null };

const CLAVE = "asistente-conversacion";
const SALUDO = "¡Hola! Cuéntame qué necesitas para tu negocio.";
const SUGERENCIAS = ["Una página web", "Automatizar mi inventario", "¿Cuánto cuesta una app?"];

// Lo que se le manda al asistente: si en un turno preparó una solicitud, se lo recordamos en ese mensaje
const paraEnviar = (mensajes: Mensaje[]): MensajeChat[] =>
  mensajes.map(({ rol, texto, nota }) => ({ rol, texto: [texto, nota].filter(Boolean).join("\n\n") }));

const notaDe = (b: Borrador) => `[Solicitud preparada. Servicio: ${b.servicio}. Resumen: ${b.resumen}]`;

// `flotante`: dentro del panel de la esquina; ocupa todo su alto y lleva el encabezado y la nota adentro.
export default function Chat({ flotante = false, encabezado }: { flotante?: boolean; encabezado?: ReactNode }) {
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [borrador, setBorrador] = useState<Borrador | null>(null);
  const [texto, setTexto] = useState("");
  const [respondiendo, setRespondiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demo, setDemo] = useState(false);
  const desplazableRef = useRef<HTMLDivElement>(null);
  const cargado = useRef(false);

  // Recupera la conversación guardada al abrir la página
  useEffect(() => {
    try {
      const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? "null") as Guardado | null;
      if (guardado?.mensajes?.length) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMensajes(guardado.mensajes);
        setBorrador(guardado.borrador);
      }
    } catch {}
    cargado.current = true;
  }, []);

  useEffect(() => {
    if (!cargado.current || respondiendo) return;
    try {
      if (mensajes.length) localStorage.setItem(CLAVE, JSON.stringify({ mensajes, borrador } satisfies Guardado));
      else localStorage.removeItem(CLAVE);
    } catch {}
  }, [mensajes, borrador, respondiendo]);

  useEffect(() => {
    if (mensajes.length === 0) return;
    // Baja dentro del cuadro del chat, sin mover la página
    const caja = desplazableRef.current;
    caja?.scrollTo({ top: caja.scrollHeight, behavior: "smooth" });
  }, [mensajes, borrador, error]);

  const escritos = mensajes.filter((m) => m.rol === "tu").length;
  const sinMensajes = escritos >= LIMITES.mensajesPorConversacion;

  async function preguntar(contenido: string) {
    const limpio = contenido.trim();
    if (!limpio || respondiendo || sinMensajes) return;
    setError(null);
    setTexto("");
    const conversacion: Mensaje[] = [...mensajes, { rol: "tu", texto: limpio }];
    setMensajes([...conversacion, { rol: "asistente", texto: "" }]);
    setRespondiendo(true);

    let respuesta = "";
    let nuevo: Borrador | null = null;
    let fallo: string | null = null;
    try {
      const r = await fetch("/api/asistente", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mensajes: paraEnviar(conversacion) }),
      });
      if (!r.ok || !r.body) {
        const datos = (await r.json().catch(() => null)) as { error?: string } | null;
        throw new Error(datos?.error ?? "El asistente no pudo responder. Inténtalo otra vez en un momento.");
      }
      const lector = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let pendiente = "";
      for (;;) {
        const { value, done } = await lector.read();
        if (done) break;
        pendiente += value;
        const lineas = pendiente.split("\n");
        pendiente = lineas.pop() ?? "";
        for (const linea of lineas) {
          if (!linea) continue;
          const evento = JSON.parse(linea) as EventoAsistente;
          if (evento.tipo === "texto") {
            respuesta += evento.texto;
            setMensajes([...conversacion, { rol: "asistente", texto: respuesta }]);
          } else if (evento.tipo === "borrador") {
            nuevo = { servicio: evento.servicio, resumen: evento.resumen };
          } else if (evento.tipo === "demo") {
            setDemo(true);
          } else if (evento.tipo === "error") {
            fallo = evento.mensaje;
          }
        }
      }
    } catch (e) {
      fallo = e instanceof Error && e.message ? e.message : "Revisa tu internet e inténtalo otra vez.";
    }

    if (!respuesta.trim() && !nuevo) {
      // Sin respuesta: se quita el mensaje para que la persona lo pueda volver a enviar tal cual
      setMensajes(mensajes);
      setTexto(limpio);
      setError(fallo ?? "El asistente no pudo responder. Inténtalo otra vez.");
    } else {
      const final: Mensaje = { rol: "asistente", texto: respuesta.trim() || "Aquí está tu solicitud. Revísala y envíala cuando quieras." };
      if (nuevo) {
        final.nota = notaDe(nuevo);
        setBorrador(nuevo);
      }
      setMensajes([...conversacion, final]);
      if (fallo) setError(fallo);
    }
    setRespondiendo(false);
  }

  function enviarFormulario(e: FormEvent) {
    e.preventDefault();
    preguntar(texto);
  }

  function teclas(e: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter envía; Shift+Enter hace un salto de línea
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      preguntar(texto);
    }
  }

  function empezarDeNuevo() {
    setMensajes([]);
    setBorrador(null);
    setError(null);
    setTexto("");
  }

  return (
    <div className={flotante ? "flex h-full min-h-0 flex-col" : "flex flex-col gap-3"}>
      {demo && !flotante && (
        <p role="note" className="rounded-xl border border-cielo bg-cielo/25 px-4 py-2.5 text-sm dark:bg-cielo/10">
          <strong className="font-semibold">Modo demostración:</strong> respuestas de ejemplo para ver cómo funciona. Solo aparece en tu computador mientras no conectes la llave de Claude.
        </p>
      )}
      {/* El cuadro del chat: borde delgado en naranja metalizado y la luna de LymunArt de fondo */}
      <div className={`borde-metalizado rounded-3xl p-px ${flotante ? "flex min-h-0 flex-1 flex-col shadow-[0_24px_60px_-20px] shadow-black/50" : "shadow-[0_18px_40px_-24px] shadow-boton/50"}`}>
        <div className={`relative flex flex-col overflow-hidden rounded-[calc(1.5rem-1px)] bg-fondo ${flotante ? "min-h-0 flex-1" : "h-[min(70vh,600px)]"}`}>
          {encabezado}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo/lymunart-luna.svg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 h-[78%] -translate-x-1/2 -translate-y-1/2 opacity-[0.07] select-none dark:opacity-[0.09]"
          />

          <div ref={desplazableRef} className="relative flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-4 sm:p-5">
            {demo && flotante && (
              <p role="note" className="rounded-xl border border-cielo bg-cielo/25 px-3 py-2 text-xs dark:bg-cielo/10">
                <strong className="font-semibold">Modo demostración:</strong> respuestas de ejemplo.
              </p>
            )}
            <div role="log" aria-live="polite" aria-label="Conversación con el asistente" className="flex flex-col gap-3">
              <Burbuja rol="asistente">{SALUDO}</Burbuja>
              {mensajes.length === 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {SUGERENCIAS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => preguntar(s)}
                      className="tactil min-h-11 rounded-full border border-linea bg-superficie/80 px-4 py-2 text-sm font-medium backdrop-blur-sm hover:border-naranja"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
              {mensajes.map((m, i) => (
                <Burbuja key={i} rol={m.rol}>
                  {m.texto || <span className="text-tinta-suave">Escribiendo…</span>}
                </Burbuja>
              ))}
            </div>

            {borrador && !respondiendo && <EnviarSolicitud borrador={borrador} alCambiar={(resumen) => setBorrador({ ...borrador, resumen })} alEnviar={empezarDeNuevo} />}

            <Fallo>{error}</Fallo>
          </div>

          {sinMensajes ? (
            <p className="relative border-t border-linea bg-superficie/90 p-4 text-tinta-suave">
              Esta conversación llegó a su límite. Envía tu solicitud o{" "}
              <button type="button" onClick={empezarDeNuevo} className="font-semibold text-tinta underline decoration-cielo decoration-2 underline-offset-4">
                empieza una nueva
              </button>
              .
            </p>
          ) : (
            <form onSubmit={enviarFormulario} className="relative flex items-end gap-2 border-t border-linea bg-superficie/90 p-2.5 backdrop-blur-sm sm:p-3">
              <label htmlFor="mensaje-asistente" className="sr-only">Tu mensaje</label>
              <textarea
                id="mensaje-asistente"
                rows={1}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                onKeyDown={teclas}
                maxLength={LIMITES.caracteresPorMensaje}
                placeholder="Escribe aquí lo que necesitas…"
                className="field-sizing-content max-h-36 min-h-11 flex-1 resize-none rounded-xl bg-transparent px-3 py-2.5 text-base text-tinta outline-none! placeholder:text-tinta-suave focus-visible:bg-fondo"
              />
              <Boton type="submit" disabled={respondiendo || !texto.trim()} aria-label="Enviar mensaje" className="shrink-0">
                {respondiendo ? "…" : "Enviar"}
              </Boton>
            </form>
          )}
          {flotante && <Nota flotante mensajes={mensajes.length} respondiendo={respondiendo} alReiniciar={empezarDeNuevo} />}
        </div>
      </div>

      {!flotante && <Nota mensajes={mensajes.length} respondiendo={respondiendo} alReiniciar={empezarDeNuevo} />}
    </div>
  );
}

function Nota({ mensajes, respondiendo, alReiniciar, flotante = false }: { mensajes: number; respondiendo: boolean; alReiniciar: () => void; flotante?: boolean }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-tinta-suave ${flotante ? "relative bg-superficie/90 px-4 pb-2.5 text-xs" : "px-1 text-sm"}`}>
      <p>{flotante ? "Asistente con IA: puede equivocarse." : "Asistente con IA: puede equivocarse y sus precios son aproximados."}</p>
      {mensajes > 0 && (
        <button type="button" onClick={alReiniciar} disabled={respondiendo} className="underline-offset-4 hover:text-tinta hover:underline disabled:opacity-50">
          Empezar de nuevo
        </button>
      )}
    </div>
  );
}

function Burbuja({ rol, children }: { rol: MensajeChat["rol"]; children: ReactNode }) {
  return rol === "tu" ? (
    <p className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-cielo/50 px-4 py-2.5 whitespace-pre-line text-tinta dark:bg-cielo/20">
      <span className="sr-only">Tú: </span>
      {children}
    </p>
  ) : (
    <p className="max-w-[85%] self-start rounded-2xl rounded-bl-md border border-linea bg-superficie/85 px-4 backdrop-blur-sm py-2.5 whitespace-pre-line">
      <span className="sr-only">Asistente: </span>
      {children}
    </p>
  );
}

// La solicitud que preparó el asistente. Para enviarla hace falta cuenta: así LymunArt sabe a quién responder.
function EnviarSolicitud({ borrador, alCambiar, alEnviar }: { borrador: Borrador; alCambiar: (resumen: string) => void; alEnviar: () => void }) {
  const { sb, cargando, usuario } = useSesion();
  const [paso, setPaso] = useState<"revisar" | "entrar" | "perfil" | "enviando" | "enviada">("revisar");
  const [error, setError] = useState<string | null>(null);

  async function enviar() {
    if (!sb) return setError("Por ahora no podemos recibir solicitudes. Inténtalo más tarde.");
    if (!borrador.resumen.trim()) return setError("Escribe qué necesitas antes de enviar.");
    if (!usuario) {
      // Queda guardada: al abrir el enlace del correo, la cuenta la envía apenas termine de crearse
      guardarPendiente(borrador);
      return setPaso("entrar");
    }
    setError(null);
    setPaso("enviando");
    try {
      if (!(await leerPerfil(sb, usuario.id))) return setPaso("perfil");
      await pedir(sb, borrador.servicio, borrador.resumen);
      // Ya está en la cuenta del cliente: la conversación no se sigue guardando en el navegador
      try {
        localStorage.removeItem(CLAVE);
      } catch {}
      setPaso("enviada");
    } catch (e) {
      setError(errorDe(e));
      setPaso("revisar");
    }
  }

  if (paso === "enviada") {
    return (
      <div role="status" className="flex flex-col gap-3 rounded-2xl border border-linea bg-superficie p-5 sm:p-6">
        <h2 className="font-titulo text-xl font-semibold tracking-[-0.015em]">¡Listo, recibimos tu solicitud!</h2>
        <p className="text-tinta-suave">Andrés la va a revisar y te prepara una propuesta con tiempos y costos. Tú decides si seguimos.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/cuenta" className="tactil inline-flex min-h-11 items-center rounded-xl bg-boton px-5 py-2.5 text-sm font-semibold text-white hover:bg-boton-hover">
            Ver mi cuenta
          </Link>
          <Boton variante="suave" onClick={alEnviar}>Nueva conversación</Boton>
        </div>
      </div>
    );
  }

  if (paso === "entrar") {
    return <Entrar volverA="/cuenta" texto="Para enviar tu solicitud, escribe tu correo. Te mandamos un enlace: al abrirlo creas tu cuenta y tu solicitud queda enviada, lista para que sigas su avance." />;
  }

  if (paso === "perfil" && usuario) {
    return <CompletarPerfil correo={usuario.email ?? ""} alGuardar={enviar} />;
  }

  return (
    <section aria-labelledby="titulo-solicitud" className="flex flex-col gap-4 rounded-2xl border-2 border-naranja/60 bg-superficie p-5 sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 id="titulo-solicitud" className="font-titulo text-xl font-semibold tracking-[-0.015em]">Tu solicitud</h2>
        <p className="text-sm text-tinta-suave">{nombreServicio(borrador.servicio)}</p>
      </div>
      <AreaTexto
        etiqueta="Lo que le vamos a contar a LymunArt"
        ayuda="Puedes cambiar lo que quieras antes de enviarla."
        rows={6}
        maxLength={4000}
        value={borrador.resumen}
        onChange={(e) => alCambiar(e.target.value)}
      />
      <Fallo>{error}</Fallo>
      <Boton onClick={enviar} disabled={cargando || paso === "enviando"} className="w-full sm:w-fit">
        {paso === "enviando" ? "Enviando…" : "Enviar solicitud"}
      </Boton>
    </section>
  );
}
