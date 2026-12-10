import { servicios } from "@/lib/servicios";
import type { Borrador } from "./tipos";

// La solicitud que preparó el asistente mientras la persona entra con el enlace de su correo.
// Se guarda en este navegador y la página de la cuenta la envía apenas la persona termina de crear su cuenta.

const CLAVE = "solicitud-pendiente";

export function guardarPendiente(borrador: Borrador) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(borrador));
  } catch {}
}

// La lee y la borra de una vez, para que no se envíe dos veces
export function tomarPendiente(): Borrador | null {
  try {
    const b = JSON.parse(localStorage.getItem(CLAVE) ?? "null") as Borrador | null;
    localStorage.removeItem(CLAVE);
    if (!b || !servicios.some((s) => s.id === b.servicio) || typeof b.resumen !== "string" || !b.resumen.trim()) return null;
    return { servicio: b.servicio, resumen: b.resumen.slice(0, 4000) };
  } catch {
    return null;
  }
}

export function hayPendiente() {
  try {
    return localStorage.getItem(CLAVE) !== null;
  } catch {
    return false;
  }
}
