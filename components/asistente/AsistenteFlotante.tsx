"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Chat from "@/components/asistente/Chat";

// El Asistente LymunArt en la esquina de todas las páginas: un botón con la luna que abre el chat.
// Si la persona no lo toca en un rato, aparece una nubecita que se puede cerrar.
// Los enlaces a /asistente (como "Cuéntanos tu idea") abren este panel en vez de cambiar de página.

const ESPERA_NUBE = 6000;
const NUBE_CERRADA = "asistente-nube-cerrada";
const CONVERSACION = "asistente-conversacion";

// Páginas donde no va: la del chat completo y el panel de administración
const oculto = (ruta: string) => ruta.startsWith("/asistente") || ruta.startsWith("/admin");

export default function AsistenteFlotante() {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const [montado, setMontado] = useState(false);
  const [nube, setNube] = useState(false);
  const botonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  function abrir() {
    setMontado(true);
    setAbierto(true);
    setNube(false);
  }

  function cerrar() {
    setAbierto(false);
    botonRef.current?.focus();
  }

  function cerrarNube() {
    setNube(false);
    try {
      sessionStorage.setItem(NUBE_CERRADA, "1");
    } catch {}
  }

  // La nubecita sale una vez por visita, y no si ya hay una conversación empezada
  useEffect(() => {
    if (oculto(ruta)) return;
    try {
      if (sessionStorage.getItem(NUBE_CERRADA) || localStorage.getItem(CONVERSACION)) return;
    } catch {}
    const t = setTimeout(() => setNube(true), ESPERA_NUBE);
    return () => clearTimeout(t);
  }, [ruta]);

  // "Cuéntanos tu idea" y demás enlaces a /asistente abren el panel aquí mismo
  useEffect(() => {
    if (oculto(ruta)) return;
    function alHacerClic(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const enlace = (e.target as Element | null)?.closest?.("a[href]");
      if (!enlace || new URL((enlace as HTMLAnchorElement).href).pathname !== "/asistente") return;
      // Se atrapa antes de que el enlace de Next cambie de página
      e.preventDefault();
      e.stopPropagation();
      abrir();
    }
    document.addEventListener("click", alHacerClic, true);
    return () => document.removeEventListener("click", alHacerClic, true);
  }, [ruta]);

  // Al abrir, el cursor va al campo del mensaje; Escape cierra
  useEffect(() => {
    if (!abierto) return;
    const campo = panelRef.current?.querySelector<HTMLTextAreaElement>("textarea");
    const t = setTimeout(() => campo?.focus({ preventScroll: true }), 60);
    function teclas(e: KeyboardEvent) {
      if (e.key === "Escape") cerrar();
    }
    document.addEventListener("keydown", teclas);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", teclas);
    };
  }, [abierto]);

  if (oculto(ruta)) return null;

  return (
    <>
      {/* El chat se monta la primera vez que se abre y queda vivo: si se cierra a mitad de respuesta, no se pierde */}
      {montado && (
        <div
          ref={panelRef}
          id="panel-asistente"
          role="dialog"
          aria-label="Asistente LymunArt"
          aria-hidden={!abierto}
          inert={!abierto}
          data-abierto={abierto}
          className="panel-asistente fixed inset-2 z-50 flex flex-col sm:inset-auto sm:right-6 sm:bottom-24 sm:h-[min(640px,calc(100dvh-8rem))] sm:w-[400px]"
        >
          <Chat
            flotante
            encabezado={
              <div className="relative flex items-center justify-between gap-3 border-b border-linea bg-superficie/90 py-2 pr-2 pl-4 backdrop-blur-sm">
                <div className="flex items-center gap-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logo/lymunart-luna.svg" alt="" aria-hidden="true" className="h-7 w-auto" />
                  <div className="flex flex-col leading-tight">
                    <p className="font-titulo font-semibold">Asistente LymunArt</p>
                    <p className="text-xs text-tinta-suave">Te responde a cualquier hora</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={cerrar}
                  aria-label="Cerrar el asistente"
                  className="tactil flex size-11 items-center justify-center rounded-xl text-tinta-suave hover:bg-fondo hover:text-tinta"
                >
                  <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
                    <path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            }
          />
        </div>
      )}

      <div className={`fixed right-4 bottom-4 z-40 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6 ${abierto ? "max-sm:hidden" : ""}`}>
        {nube && !abierto && (
          <div className="nube-asistente relative flex items-start gap-1 rounded-2xl rounded-br-md border border-linea bg-superficie py-2 pr-1.5 pl-4 shadow-[0_12px_32px_-16px_rgb(30_27_46/0.45)]">
            <button type="button" onClick={abrir} className="py-1.5 text-left font-medium">
              ¿En qué te colaboro?
            </button>
            <button
              type="button"
              onClick={cerrarNube}
              aria-label="Cerrar el mensaje"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-tinta-suave hover:bg-fondo hover:text-tinta"
            >
              <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}

        <button
          ref={botonRef}
          type="button"
          onClick={() => (abierto ? cerrar() : abrir())}
          aria-expanded={abierto}
          aria-controls={montado ? "panel-asistente" : undefined}
          aria-label={abierto ? "Cerrar el asistente" : "Abrir el Asistente LymunArt"}
          className="borde-metalizado tactil rounded-full p-[1.5px] shadow-[0_12px_28px_-10px] shadow-boton/60"
        >
          <span className="flex size-14 items-center justify-center rounded-full bg-tinta-fija">
            {abierto ? (
              <svg viewBox="0 0 20 20" className="size-6 text-white" aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/logo/lymunart-luna.svg" alt="" aria-hidden="true" className="h-9 w-auto translate-x-px" />
            )}
          </span>
        </button>
      </div>
    </>
  );
}
