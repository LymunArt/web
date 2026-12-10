import type { IdServicio } from "@/lib/servicios";

// Lo que comparten el chat (navegador) y la ruta /api/asistente (servidor).

export const LIMITES = {
  // Mensajes que una persona puede escribir en una conversación y en un día
  mensajesPorConversacion: 25,
  mensajesPorDia: 60,
  caracteresPorMensaje: 1500,
} as const;

export type MensajeChat = { rol: "tu" | "asistente"; texto: string };

export type Borrador = { servicio: IdServicio; resumen: string };

export type EventoAsistente =
  | { tipo: "texto"; texto: string }
  | ({ tipo: "borrador" } & Borrador)
  | { tipo: "error"; mensaje: string }
  | { tipo: "demo" }
  | { tipo: "fin" };
