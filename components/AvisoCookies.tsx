"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

// Aviso informativo, no un "aceptar o rechazar": la página solo guarda en el navegador lo necesario para
// funcionar (sesión y tema) y no usa cookies de publicidad ni de seguimiento, así que no hay nada opcional
// que rechazar. Si algún día se agrega analítica o publicidad, este aviso debe pedir consentimiento antes.
const LLAVE = "aviso-cookies";
const oyentes = new Set<() => void>();

function leer() {
  try {
    return localStorage.getItem(LLAVE) === "visto";
  } catch {
    return true;
  }
}

function suscribir(avisar: () => void) {
  oyentes.add(avisar);
  return () => oyentes.delete(avisar);
}

export default function AvisoCookies() {
  // En el servidor se asume "visto" para no mostrar el aviso por un instante antes de saber
  const visto = useSyncExternalStore(suscribir, leer, () => true);
  if (visto) return null;

  function cerrar() {
    try {
      localStorage.setItem(LLAVE, "visto");
    } catch {}
    oyentes.forEach((avisar) => avisar());
  }

  return (
    <section
      aria-label="Aviso de cookies"
      className="entrada fixed right-26 bottom-4 left-4 z-30 mx-auto flex max-w-md flex-col gap-3 rounded-2xl border border-linea bg-superficie p-5 shadow-[0_12px_32px_-16px_rgb(30_27_46/0.35)] sm:inset-x-auto sm:left-6 sm:mx-0"
    >
      <p className="text-sm leading-relaxed">
        Solo guardamos en tu navegador lo necesario para que la página funcione, como tu sesión y el modo claro u oscuro. No
        usamos cookies de publicidad ni de seguimiento.
      </p>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={cerrar}
          className="min-h-10 rounded-xl bg-boton px-4 text-sm font-semibold text-white transition-[background-color,scale] duration-100 hover:bg-boton-hover active:scale-[0.97]"
        >
          Entendido
        </button>
        <Link href="/privacidad#cookies" className="text-sm font-medium text-tinta-suave underline decoration-cielo decoration-2 underline-offset-4 hover:text-tinta">
          Más información
        </Link>
      </div>
    </section>
  );
}
