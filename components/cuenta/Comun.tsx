"use client";

import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { useEffect, useId, useState, type FormEvent, type ReactNode, type TextareaHTMLAttributes } from "react";
import { Boton, Campo } from "@/components/finanzas/Ui";
import { crearPerfil, ErrorPortal } from "@/lib/portal";
import { VERSION_POLITICA } from "@/lib/privacidad";
import { supabase } from "@/lib/supabase";

// Piezas compartidas por /cuenta (clientes) y /admin (fundador).

export const errorDe = (e: unknown, porDefecto = "No pudimos conectarnos. Revisa tu internet e inténtalo otra vez.") =>
  e instanceof ErrorPortal ? e.message : porDefecto;

// La sesión de Supabase: quién está adentro, o null. `cargando` mientras se averigua.
export function useSesion() {
  const sb = supabase();
  const [cargando, setCargando] = useState(!!sb);
  const [usuario, setUsuario] = useState<User | null>(null);

  useEffect(() => {
    if (!sb) return;
    // Avisa al abrir la página (con la sesión guardada) y cada vez que alguien entra o sale
    const { data } = sb.auth.onAuthStateChange((_evento, sesion) => {
      setUsuario(sesion?.user ?? null);
      setCargando(false);
    });
    return () => data.subscription.unsubscribe();
  }, [sb]);

  return { sb, cargando, usuario };
}

export function Pagina({ titulo, intro, accion, children }: { titulo: string; intro?: ReactNode; accion?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pt-12 pb-24 sm:px-6 md:pt-16">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-xl flex-col gap-3">
          <h1 className="font-titulo text-[clamp(2rem,5vw,3rem)] leading-[1.05] font-bold tracking-[-0.035em]">{titulo}</h1>
          {intro && <p className="text-lg leading-relaxed text-tinta-suave">{intro}</p>}
        </div>
        {accion}
      </div>
      {children}
    </div>
  );
}

export function Estado({ children }: { children: ReactNode }) {
  return <p role="status" className="py-16 text-center text-tinta-suave">{children}</p>;
}

export function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="mb-12">
      <h2 id={id} className="mb-5 font-titulo text-xl font-semibold tracking-[-0.02em]">{titulo}</h2>
      {children}
    </section>
  );
}

export function Tarjeta({ children }: { children: ReactNode }) {
  return <article className="flex flex-col gap-4 rounded-2xl border border-linea bg-superficie p-5 sm:p-6">{children}</article>;
}

export function Chip({ children, tono = "neutro" }: { children: ReactNode; tono?: "neutro" | "atencion" | "listo" }) {
  const tonos = {
    neutro: "border border-linea text-tinta-suave",
    atencion: "bg-naranja-claro text-[#7A3608] dark:bg-naranja/20 dark:text-naranja-claro",
    listo: "bg-cielo/45 text-cielo-tinta dark:bg-cielo/15 dark:text-cielo",
  };
  return <span className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold ${tonos[tono]}`}>{children}</span>;
}

export function AreaTexto({ etiqueta, ayuda, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { etiqueta: string; ayuda?: string }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{etiqueta}</label>
      <textarea
        id={id}
        rows={4}
        aria-describedby={ayuda ? `${id}-ayuda` : undefined}
        {...props}
        className="min-h-24 w-full rounded-xl border border-linea bg-superficie px-3.5 py-2.5 text-base text-tinta placeholder:text-tinta-suave hover:border-tinta-suave"
      />
      {ayuda && <p id={`${id}-ayuda`} className="text-sm text-tinta-suave">{ayuda}</p>}
    </div>
  );
}

export function Fallo({ children }: { children: ReactNode }) {
  return children ? <p role="alert" className="text-sm font-medium text-boton-hover dark:text-naranja">{children}</p> : null;
}

export function BotonSalir() {
  return (
    <Boton variante="suave" onClick={() => supabase()?.auth.signOut()}>
      Cerrar sesión
    </Boton>
  );
}

// Entrar o crear cuenta con un enlace al correo: no hay clave que recordar
export function Entrar({ volverA, texto }: { volverA: string; texto: string }) {
  const [correo, setCorreo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const sb = supabase();
    if (!sb) return;
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(correo.trim())) return setError("Revisa tu correo: parece que le falta algo.");
    setEnviando(true);
    const { error } = await sb.auth.signInWithOtp({
      email: correo.trim(),
      options: { emailRedirectTo: `${window.location.origin}${volverA}` },
    });
    setEnviando(false);
    if (!error) return setEnviado(true);
    setError(
      error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit"
        ? "Se enviaron muchos correos en poco tiempo. Espera unos minutos e inténtalo otra vez."
        : "No pudimos enviarte el enlace. Inténtalo otra vez en unos minutos.",
    );
  }

  return (
    <div className="mx-auto max-w-md">
      {enviado ? (
        <div role="status" className="flex flex-col gap-3 rounded-2xl border border-linea bg-superficie p-6 sm:p-7">
          <h2 className="font-titulo text-xl font-semibold tracking-[-0.015em]">Revisa tu correo</h2>
          <p className="text-tinta-suave">
            Te enviamos un enlace a <strong className="font-semibold text-tinta">{correo.trim()}</strong>. Ábrelo desde este
            mismo dispositivo para entrar. Si no aparece en unos minutos, mira en spam.
          </p>
          <button type="button" onClick={() => setEnviado(false)} className="w-fit text-sm font-medium text-tinta-suave underline decoration-cielo decoration-2 underline-offset-4 hover:text-tinta">
            Usar otro correo
          </button>
        </div>
      ) : (
        <form onSubmit={enviar} noValidate className="flex flex-col gap-4 rounded-2xl border border-linea bg-superficie p-6 sm:p-7">
          <p className="text-tinta-suave">{texto}</p>
          <Campo etiqueta="Tu correo" type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} />
          <Fallo>{error}</Fallo>
          <Boton type="submit" disabled={enviando} className="w-full">
            {enviando ? "Un momento…" : "Enviarme el enlace"}
          </Boton>
          <p className="text-sm text-tinta-suave">Si es tu primera vez, el enlace también crea tu cuenta.</p>
        </form>
      )}
    </div>
  );
}

// Primer ingreso: datos de contacto y autorización del tratamiento de datos (Ley 1581 de 2012)
export function CompletarPerfil({ correo, alGuardar }: { correo: string; alGuardar: () => void }) {
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    const sb = supabase();
    if (!sb) return;
    setError(null);
    if (!nombre.trim()) return setError("Escribe tu nombre.");
    if (!acepta) return setError("Para continuar necesitamos tu autorización para tratar tus datos.");
    setGuardando(true);
    try {
      await crearPerfil(sb, { nombre, telefono, empresa, version_politica: VERSION_POLITICA });
      alGuardar();
    } catch (err) {
      setError(errorDe(err));
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={guardar} noValidate className="mx-auto flex max-w-md flex-col gap-4 rounded-2xl border border-linea bg-superficie p-6 sm:p-7">
      <div className="flex flex-col gap-1">
        <h2 className="font-titulo text-xl font-semibold tracking-[-0.015em]">Cuéntanos quién eres</h2>
        <p className="text-sm text-tinta-suave">Entraste como {correo}. Solo lo necesario para atenderte.</p>
      </div>
      <Campo etiqueta="Tu nombre" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      <Campo etiqueta="Celular (opcional)" type="tel" autoComplete="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
      <Campo etiqueta="Tu empresa o negocio (opcional)" autoComplete="organization" value={empresa} onChange={(e) => setEmpresa(e.target.value)} />
      <label className="flex gap-3 text-sm leading-relaxed">
        <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#BF5612]" />
        <span>
          Autorizo a LymunArt a tratar mis datos para atender mis solicitudes, según la{" "}
          <Link href="/privacidad" target="_blank" className="font-semibold underline decoration-cielo decoration-2 underline-offset-2">
            política de tratamiento de datos
          </Link>
          .
        </span>
      </label>
      <Fallo>{error}</Fallo>
      <Boton type="submit" disabled={guardando} className="w-full">
        {guardando ? "Un momento…" : "Continuar"}
      </Boton>
    </form>
  );
}
