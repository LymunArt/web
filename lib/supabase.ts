import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cliente: SupabaseClient | null = null;

// Un solo cliente de Supabase para la cuenta de clientes y el panel del fundador.
// Devuelve null si faltan las variables de entorno (por ejemplo, en un computador sin .env.local).
export function supabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !llave) return null;
  cliente ??= createClient(url, llave);
  return cliente;
}
