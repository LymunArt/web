"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import BotonAccesoDev from "@/components/BotonAccesoDev";
import { Boton, Selector } from "@/components/finanzas/Ui";
import { SERVICIOS_PARA_DEV } from "@/lib/acceso-dev";
import {
  decidirEtapa, decidirPropuesta, fecha, leerPerfil, leerSolicitudes, leerTrabajos, nombreServicio, pedir, pesos,
  serviciosCompletados, textoEstadoEtapa, textoEstadoSolicitud, type Etapa, type Perfil, type Solicitud, type Trabajo,
} from "@/lib/portal";
import { guardarPendiente, hayPendiente, tomarPendiente } from "@/lib/asistente/pendiente";
import { servicios, type IdServicio } from "@/lib/servicios";
import { AreaTexto, BotonSalir, Chip, CompletarPerfil, Entrar, errorDe, Estado, Fallo, Pagina, Seccion, Tarjeta, useSesion } from "./Comun";

type Datos = { perfil: Perfil | null; solicitudes: Solicitud[]; trabajos: Trabajo[]; completados: number | null };

export default function PanelCliente() {
  const { sb, cargando, usuario } = useSesion();
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recienEnviada, setRecienEnviada] = useState(false);

  const recargar = useCallback(async () => {
    if (!sb || !usuario) return;
    try {
      const perfil = await leerPerfil(sb, usuario.id);
      if (!perfil) return setDatos({ perfil, solicitudes: [], trabajos: [], completados: null });
      // Si venía del asistente con una solicitud lista, se envía ahora que ya tiene cuenta
      const pendiente = tomarPendiente();
      if (pendiente) {
        try {
          await pedir(sb, pendiente.servicio, pendiente.resumen);
        } catch (e) {
          guardarPendiente(pendiente); // no se pierde: se intenta otra vez al recargar
          throw e;
        }
        try {
          localStorage.removeItem("asistente-conversacion");
        } catch {}
        setRecienEnviada(true);
      }
      const [solicitudes, trabajos, completados] = await Promise.all([leerSolicitudes(sb), leerTrabajos(sb), serviciosCompletados(sb)]);
      setDatos({ perfil, solicitudes, trabajos, completados });
      setError(null);
    } catch (e) {
      setError(errorDe(e));
    }
  }, [sb, usuario]);

  useEffect(() => {
    // Carga desde la base al tener sesión; el estado se fija cuando llega la respuesta
    // eslint-disable-next-line react-hooks/set-state-in-effect
    recargar();
  }, [recargar]);

  if (!sb) return <Pagina titulo="Tu cuenta"><Estado>La cuenta de clientes todavía no está disponible.</Estado></Pagina>;
  if (cargando) return <Pagina titulo="Tu cuenta"><Estado>Abriendo tu cuenta…</Estado></Pagina>;
  if (!usuario) {
    return (
      <Pagina titulo="Tu cuenta" intro="Pide un servicio, revisa las propuestas y aprueba cada etapa de tu proyecto. Tú decides.">
        <Entrar volverA="/cuenta" texto="Escribe tu correo y te enviamos un enlace para entrar. Sin claves que recordar." />
      </Pagina>
    );
  }
  if (error && !datos) return <Pagina titulo="Tu cuenta"><Estado>{error}</Estado></Pagina>;
  if (!datos) return <Pagina titulo="Tu cuenta"><Estado>Abriendo tu cuenta…</Estado></Pagina>;
  if (!datos.perfil) {
    return (
      <Pagina titulo="Bienvenido a LymunArt" intro={hayPendiente() ? "Último paso: cuéntanos quién eres y enviamos la solicitud que preparaste con el asistente." : undefined}>
        <CompletarPerfil correo={usuario.email ?? ""} alGuardar={recargar} />
      </Pagina>
    );
  }

  const { perfil, solicitudes, trabajos, completados } = datos;
  const abiertas = solicitudes.filter((s) => s.estado === "nueva" || s.estado === "propuesta");
  const cerradas = solicitudes.filter((s) => s.estado === "rechazada" || s.estado === "cancelada");
  const primerNombre = perfil.nombre.split(" ")[0];

  return (
    <Pagina titulo={`Hola, ${primerNombre}`} intro="Aquí ves todo lo que tienes con LymunArt." accion={<BotonSalir />}>
      {error && <div className="mb-6"><Fallo>{error}</Fallo></div>}

      {recienEnviada && (
        <div role="status" className="mb-8 rounded-2xl border-2 border-naranja/60 bg-superficie p-5 sm:p-6">
          <p className="font-titulo text-lg font-semibold">¡Listo, recibimos tu solicitud!</p>
          <p className="mt-1 text-tinta-suave">Andrés la va a revisar y te prepara una propuesta con tiempos y costos. Aquí mismo la vas a ver y decides si seguimos.</p>
        </div>
      )}

      {completados !== null && <ProgresoDev completados={completados} />}

      {abiertas.length > 0 && (
        <Seccion titulo="Tus solicitudes">
          <div className="flex flex-col gap-4">
            {abiertas.map((s) => <TarjetaSolicitud key={s.id} sb={sb} solicitud={s} alCambiar={recargar} />)}
          </div>
        </Seccion>
      )}

      {trabajos.length > 0 && (
        <Seccion titulo="Tus trabajos">
          <div className="flex flex-col gap-4">
            {trabajos.map((t) => <TarjetaTrabajo key={t.id} sb={sb} trabajo={t} alCambiar={recargar} />)}
          </div>
        </Seccion>
      )}

      <Seccion titulo={solicitudes.length ? "Pedir otro servicio" : "¿Qué necesitas?"}>
        <NuevaSolicitud sb={sb} alEnviar={recargar} />
      </Seccion>

      {cerradas.length > 0 && (
        <Seccion titulo="Solicitudes cerradas">
          <ul className="flex flex-col divide-y divide-linea rounded-2xl border border-linea">
            {cerradas.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <span>{nombreServicio(s.servicio)} · {fecha(s.creado_en)}</span>
                <Chip>{textoEstadoSolicitud[s.estado]}</Chip>
              </li>
            ))}
          </ul>
        </Seccion>
      )}
    </Pagina>
  );
}

function ProgresoDev({ completados }: { completados: number }) {
  if (completados >= SERVICIOS_PARA_DEV) {
    return <div className="mb-12"><BotonAccesoDev servicios={completados} enPanel /></div>;
  }
  return (
    <p className="mb-12 rounded-2xl bg-cielo/35 p-5 text-sm leading-relaxed dark:bg-cielo/10">
      <strong className="font-semibold">LymunArt Dev:</strong> llevas {completados} de {SERVICIOS_PARA_DEV} trabajos completados.
      Al completar {SERVICIOS_PARA_DEV} se activa tu acceso.
    </p>
  );
}

function NuevaSolicitud({ sb, alEnviar }: { sb: SupabaseClient; alEnviar: () => Promise<void> }) {
  const [servicio, setServicio] = useState<IdServicio>(servicios[0].id);
  const [descripcion, setDescripcion] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nota, setNota] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNota(null);
    if (descripcion.trim().length < 10) return setError("Cuéntanos un poco más de lo que necesitas.");
    setEnviando(true);
    try {
      await pedir(sb, servicio, descripcion);
      setDescripcion("");
      setNota("Recibimos tu solicitud. Te enviaremos una propuesta con el valor y el tiempo.");
      await alEnviar();
    } catch (err) {
      setError(errorDe(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4 rounded-2xl border border-linea bg-superficie p-5 sm:p-6">
      <Selector etiqueta="Servicio" value={servicio} onChange={(e) => setServicio(e.target.value as IdServicio)}>
        {servicios.map((s) => <option key={s.id} value={s.id}>{s.titulo}</option>)}
      </Selector>
      <AreaTexto
        etiqueta="Qué necesitas"
        value={descripcion}
        onChange={(e) => setDescripcion(e.target.value)}
        ayuda="Con tus palabras: qué quieres lograr, para cuándo y cualquier detalle que te parezca importante."
      />
      <Fallo>{error}</Fallo>
      {nota && <p role="status" className="rounded-xl bg-cielo/35 p-3 text-sm dark:bg-cielo/10">{nota}</p>}
      <Boton type="submit" disabled={enviando} className="w-full sm:w-fit">{enviando ? "Un momento…" : "Enviar solicitud"}</Boton>
    </form>
  );
}

function TarjetaSolicitud({ sb, solicitud: s, alCambiar }: { sb: SupabaseClient; solicitud: Solicitud; alCambiar: () => Promise<void> }) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decidir(acepta: boolean) {
    setError(null);
    setEnviando(true);
    try {
      await decidirPropuesta(sb, s.id, acepta);
      await alCambiar();
    } catch (err) {
      setError(errorDe(err));
      setEnviando(false);
    }
  }

  return (
    <Tarjeta>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-titulo font-semibold tracking-[-0.015em]">{nombreServicio(s.servicio)}</h3>
        <Chip tono={s.estado === "propuesta" ? "atencion" : "neutro"}>{textoEstadoSolicitud[s.estado]}</Chip>
      </div>
      <p className="text-sm whitespace-pre-line text-tinta-suave">{s.descripcion}</p>
      <p className="text-xs text-tinta-suave">Pedida el {fecha(s.creado_en)}</p>

      {s.estado === "propuesta" && s.propuesta_valor !== null && (
        <div className="flex flex-col gap-4 rounded-xl bg-fondo p-4">
          <h4 className="text-sm font-semibold">Nuestra propuesta</h4>
          {s.propuesta_detalle && <p className="text-sm whitespace-pre-line">{s.propuesta_detalle}</p>}
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-xs text-tinta-suave">Valor</dt>
              <dd className="font-titulo text-xl font-bold tabular-nums">{pesos(s.propuesta_valor)}</dd>
            </div>
            <div>
              <dt className="text-xs text-tinta-suave">Tiempo estimado</dt>
              <dd className="font-titulo text-xl font-bold tabular-nums">{s.propuesta_dias} {s.propuesta_dias === 1 ? "día" : "días"}</dd>
            </div>
          </dl>
          <Fallo>{error}</Fallo>
          <div className="flex flex-wrap gap-3">
            <Boton variante="pago" disabled={enviando} onClick={() => decidir(true)}>Aceptar propuesta</Boton>
            <Boton variante="suave" disabled={enviando} onClick={() => decidir(false)}>No, gracias</Boton>
          </div>
        </div>
      )}
    </Tarjeta>
  );
}

function TarjetaTrabajo({ sb, trabajo: t, alCambiar }: { sb: SupabaseClient; trabajo: Trabajo; alCambiar: () => Promise<void> }) {
  const aprobadas = t.etapas.filter((e) => e.estado === "aprobada").length;
  return (
    <Tarjeta>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-titulo font-semibold tracking-[-0.015em]">{t.titulo}</h3>
          <p className="text-sm text-tinta-suave">{nombreServicio(t.servicio)} · {pesos(t.valor)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip tono={t.estado === "completado" ? "listo" : "neutro"}>{t.estado === "completado" ? "Completado" : t.estado === "cancelado" ? "Cancelado" : "En curso"}</Chip>
          <Chip tono={t.pagado ? "listo" : "neutro"}>{t.pagado ? "Pagado" : "Pago pendiente"}</Chip>
        </div>
      </div>
      {t.etapas.length === 0 ? (
        <p className="text-sm text-tinta-suave">Estamos organizando las etapas de tu trabajo. Aquí aparecerán para que las revises.</p>
      ) : (
        <>
          <p className="text-sm text-tinta-suave">{aprobadas} de {t.etapas.length} etapas aprobadas</p>
          <ol className="flex flex-col gap-3">
            {t.etapas.map((e) => <EtapaCliente key={e.id} sb={sb} etapa={e} alCambiar={alCambiar} />)}
          </ol>
        </>
      )}
    </Tarjeta>
  );
}

function EtapaCliente({ sb, etapa: e, alCambiar }: { sb: SupabaseClient; etapa: Etapa; alCambiar: () => Promise<void> }) {
  const [comentario, setComentario] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decidir(aprueba: boolean) {
    setError(null);
    if (!aprueba && !comentario.trim()) return setError("Cuéntanos qué cambios quieres.");
    setEnviando(true);
    try {
      await decidirEtapa(sb, e.id, aprueba, comentario);
      await alCambiar();
    } catch (err) {
      setError(errorDe(err));
      setEnviando(false);
    }
  }

  const tono = e.estado === "aprobada" ? "listo" : e.estado === "en_revision" ? "atencion" : "neutro";
  return (
    <li className={`flex flex-col gap-3 rounded-xl border p-4 ${e.estado === "en_revision" ? "border-naranja" : "border-linea"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">{e.orden}. {e.titulo}</span>
        <Chip tono={tono}>{textoEstadoEtapa[e.estado]}</Chip>
      </div>
      {e.descripcion && <p className="text-sm whitespace-pre-line text-tinta-suave">{e.descripcion}</p>}
      {e.estado === "con_cambios" && e.comentario_cliente && (
        <p className="text-sm"><span className="font-semibold">Tu comentario:</span> {e.comentario_cliente}</p>
      )}
      {e.estado === "en_revision" && (
        <>
          <AreaTexto etiqueta="Comentarios (opcional si apruebas)" rows={2} value={comentario} onChange={(ev) => setComentario(ev.target.value)} />
          <Fallo>{error}</Fallo>
          <div className="flex flex-wrap gap-3">
            <Boton disabled={enviando} onClick={() => decidir(true)}>Aprobar etapa</Boton>
            <Boton variante="suave" disabled={enviando} onClick={() => decidir(false)}>Pedir cambios</Boton>
          </div>
        </>
      )}
    </li>
  );
}
