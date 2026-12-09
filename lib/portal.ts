import type { SupabaseClient } from "@supabase/supabase-js";
import { servicios, type IdServicio } from "./servicios";

// Lo que comparten la cuenta del cliente (/cuenta) y el panel del fundador (/admin).
// Las reglas de la base (supabase/migrations/20261209000000_clientes.sql) deciden quién ve y cambia qué.

export type Perfil = { id: string; nombre: string; telefono: string | null; empresa: string | null; es_admin: boolean };

export type EstadoSolicitud = "nueva" | "propuesta" | "aceptada" | "rechazada" | "cancelada";
export type Solicitud = {
  id: string;
  cliente_id: string;
  servicio: IdServicio;
  descripcion: string;
  estado: EstadoSolicitud;
  propuesta_detalle: string | null;
  propuesta_valor: number | null;
  propuesta_dias: number | null;
  propuesta_enviada_en: string | null;
  creado_en: string;
  perfiles?: Pick<Perfil, "nombre" | "telefono" | "empresa"> | null;
};

export type EstadoEtapa = "pendiente" | "en_revision" | "aprobada" | "con_cambios";
export type Etapa = {
  id: string;
  trabajo_id: string;
  orden: number;
  titulo: string;
  descripcion: string | null;
  estado: EstadoEtapa;
  comentario_cliente: string | null;
};

export type Trabajo = {
  id: string;
  cliente_id: string;
  titulo: string;
  servicio: IdServicio;
  valor: number;
  pagado: boolean;
  estado: "en_curso" | "completado" | "cancelado";
  creado_en: string;
  etapas: Etapa[];
  perfiles?: Pick<Perfil, "nombre"> | null;
};

export const nombreServicio = (id: string) => servicios.find((s) => s.id === id)?.titulo ?? id;

export const pesos = (valor: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(valor);

export const fecha = (iso: string) =>
  new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));

export const textoEstadoSolicitud: Record<EstadoSolicitud, string> = {
  nueva: "Esperando propuesta",
  propuesta: "Propuesta lista para ti",
  aceptada: "Aceptada",
  rechazada: "No aceptada",
  cancelada: "Cancelada",
};

export const textoEstadoEtapa: Record<EstadoEtapa, string> = {
  pendiente: "Por empezar",
  en_revision: "Lista para tu revisión",
  aprobada: "Aprobada",
  con_cambios: "Con cambios pedidos",
};

export class ErrorPortal extends Error {}

// Los errores de la base, en palabras de la persona
function fallo(error: { message: string } | null, porDefecto: string) {
  if (!error) return;
  if (/no existe o ya fue decidida|no está esperando tu revisión/.test(error.message)) throw new ErrorPortal(error.message + ".");
  throw new ErrorPortal(porDefecto);
}

const ordenarEtapas = (t: Trabajo) => ({ ...t, etapas: [...(t.etapas ?? [])].sort((a, b) => a.orden - b.orden) });

export async function leerPerfil(sb: SupabaseClient, id: string) {
  const { data, error } = await sb.from("perfiles").select("id, nombre, telefono, empresa, es_admin").eq("id", id).maybeSingle();
  fallo(error, "No pudimos cargar tu perfil.");
  return data as Perfil | null;
}

export async function crearPerfil(sb: SupabaseClient, datos: { nombre: string; telefono: string; empresa: string; version_politica: string }) {
  const { error } = await sb.from("perfiles").insert({
    nombre: datos.nombre.trim(),
    telefono: datos.telefono.trim() || null,
    empresa: datos.empresa.trim() || null,
    version_politica: datos.version_politica,
  });
  fallo(error, "No pudimos guardar tus datos. Inténtalo otra vez.");
}

export async function leerSolicitudes(sb: SupabaseClient, conCliente = false) {
  const { data, error } = await sb
    .from("solicitudes")
    .select(conCliente ? "*, perfiles(nombre, telefono, empresa)" : "*")
    .order("creado_en", { ascending: false });
  fallo(error, "No pudimos cargar las solicitudes.");
  return (data ?? []) as unknown as Solicitud[];
}

export async function leerTrabajos(sb: SupabaseClient, conCliente = false) {
  const { data, error } = await sb
    .from("trabajos")
    .select(conCliente ? "*, etapas(*), perfiles(nombre)" : "*, etapas(*)")
    .order("creado_en", { ascending: false });
  fallo(error, "No pudimos cargar los trabajos.");
  return ((data ?? []) as unknown as Trabajo[]).map(ordenarEtapas);
}

// --- Cliente ---

export async function pedir(sb: SupabaseClient, servicio: IdServicio, descripcion: string) {
  const { error } = await sb.from("solicitudes").insert({ servicio, descripcion: descripcion.trim() });
  fallo(error, "No pudimos enviar tu solicitud. Inténtalo otra vez.");
}

export async function decidirPropuesta(sb: SupabaseClient, solicitud: string, acepta: boolean) {
  const { error } = await sb.rpc("decidir_propuesta", { p_solicitud: solicitud, p_acepta: acepta });
  fallo(error, "No pudimos guardar tu decisión. Inténtalo otra vez.");
}

export async function decidirEtapa(sb: SupabaseClient, etapa: string, aprueba: boolean, comentario: string) {
  const { error } = await sb.rpc("decidir_etapa", { p_etapa: etapa, p_aprueba: aprueba, p_comentario: comentario });
  fallo(error, "No pudimos guardar tu revisión. Inténtalo otra vez.");
}

export async function serviciosCompletados(sb: SupabaseClient) {
  const { data, error } = await sb.rpc("servicios_completados");
  return error ? null : (data as number);
}

// --- Fundador ---

export async function proponer(sb: SupabaseClient, solicitud: string, p: { detalle: string; valor: number; dias: number }) {
  const { error } = await sb
    .from("solicitudes")
    .update({ estado: "propuesta", propuesta_detalle: p.detalle.trim(), propuesta_valor: p.valor, propuesta_dias: p.dias, propuesta_enviada_en: new Date().toISOString() })
    .eq("id", solicitud);
  fallo(error, "No se guardó la propuesta.");
}

export async function cancelarSolicitud(sb: SupabaseClient, solicitud: string) {
  const { error } = await sb.from("solicitudes").update({ estado: "cancelada" }).eq("id", solicitud);
  fallo(error, "No se canceló la solicitud.");
}

export async function agregarEtapa(sb: SupabaseClient, trabajo: Trabajo, titulo: string, descripcion: string) {
  const orden = Math.max(0, ...trabajo.etapas.map((e) => e.orden)) + 1;
  const { error } = await sb.from("etapas").insert({ trabajo_id: trabajo.id, orden, titulo: titulo.trim(), descripcion: descripcion.trim() || null });
  fallo(error, "No se agregó la etapa.");
}

export async function enviarARevision(sb: SupabaseClient, etapa: string) {
  const { error } = await sb.from("etapas").update({ estado: "en_revision", comentario_cliente: null, decidida_en: null }).eq("id", etapa);
  fallo(error, "No se envió la etapa a revisión.");
}

export async function cambiarTrabajo(sb: SupabaseClient, trabajo: string, cambios: Partial<Pick<Trabajo, "pagado" | "estado">>) {
  const extra = cambios.estado ? { completado_en: cambios.estado === "completado" ? new Date().toISOString() : null } : {};
  const { error } = await sb.from("trabajos").update({ ...cambios, ...extra }).eq("id", trabajo);
  fallo(error, "No se guardó el cambio.");
}
