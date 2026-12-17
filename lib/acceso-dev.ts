// Regla de LymunArt Dev: con 2 servicios completados el cliente está a uno de ganarlo;
// al completar el tercero se le activa el acceso.
export const SERVICIOS_PARA_DEV = 3;

export type EstadoDev = "sin-acceso" | "a-uno" | "activo";

export function estadoDev(serviciosCompletados: number): EstadoDev {
  if (serviciosCompletados >= SERVICIOS_PARA_DEV) return "activo";
  if (serviciosCompletados === SERVICIOS_PARA_DEV - 1) return "a-uno";
  return "sin-acceso";
}

// La sesión de Supabase se guarda en el navegador con esta llave. Si no está, nadie ha entrado
// y no hace falta cargar Supabase en las páginas públicas.
export function haySesionGuardada(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || typeof window === "undefined") return false;
  try {
    const ref = new URL(url).hostname.split(".")[0];
    return localStorage.getItem(`sb-${ref}-auth-token`) !== null;
  } catch {
    return false;
  }
}
