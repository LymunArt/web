"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Boton, Campo, CampoMonto } from "@/components/finanzas/Ui";
import {
  agregarEtapa, cambiarTrabajo, cancelarSolicitud, enviarARevision, fecha, leerPerfil, leerSolicitudes, leerTrabajos,
  nombreServicio, pesos, proponer, textoEstadoEtapa, textoEstadoSolicitud, type Perfil, type Solicitud, type Trabajo,
} from "@/lib/portal";
import { AreaTexto, BotonSalir, Chip, Entrar, errorDe, Estado, Fallo, Pagina, Seccion, Tarjeta, useSesion } from "./Comun";

// Panel del fundador: responder solicitudes, organizar etapas, marcar pagos y completar trabajos.
// La base solo deja hacer esto a quien tiene es_admin; esta pantalla no es la que protege.

type Datos = { perfil: Perfil | null; solicitudes: Solicitud[]; trabajos: Trabajo[] };

export default function PanelAdmin() {
  const { sb, cargando, usuario } = useSesion();
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    if (!sb || !usuario) return;
    try {
      const perfil = await leerPerfil(sb, usuario.id);
      if (!perfil?.es_admin) return setDatos({ perfil, solicitudes: [], trabajos: [] });
      const [solicitudes, trabajos] = await Promise.all([leerSolicitudes(sb, true), leerTrabajos(sb, true)]);
      setDatos({ perfil, solicitudes, trabajos });
      setError(null);
    } catch (e) {
      setError(errorDe(e));
    }
  }, [sb, usuario]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    recargar();
  }, [recargar]);

  if (!sb) return <Pagina titulo="Panel"><Estado>El panel todavía no está disponible.</Estado></Pagina>;
  if (cargando) return <Pagina titulo="Panel"><Estado>Abriendo el panel…</Estado></Pagina>;
  if (!usuario) return <Pagina titulo="Panel"><Entrar volverA="/admin" texto="Entra con tu correo de LymunArt." /></Pagina>;
  if (error && !datos) return <Pagina titulo="Panel"><Estado>{error}</Estado></Pagina>;
  if (!datos) return <Pagina titulo="Panel"><Estado>Abriendo el panel…</Estado></Pagina>;
  if (!datos.perfil?.es_admin) {
    return <Pagina titulo="Panel" accion={<BotonSalir />}><Estado>Esta página es solo para el equipo de LymunArt.</Estado></Pagina>;
  }

  const { solicitudes, trabajos } = datos;
  const nuevas = solicitudes.filter((s) => s.estado === "nueva");
  const esperando = solicitudes.filter((s) => s.estado === "propuesta");
  const enCurso = trabajos.filter((t) => t.estado === "en_curso");
  const terminados = trabajos.filter((t) => t.estado !== "en_curso");
  const porCobrar = trabajos.filter((t) => t.estado !== "cancelado" && !t.pagado).reduce((suma, t) => suma + Number(t.valor), 0);

  return (
    <Pagina titulo="Panel de LymunArt" accion={<BotonSalir />}>
      {error && <div className="mb-6"><Fallo>{error}</Fallo></div>}

      <dl className="mb-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["Solicitudes nuevas", String(nuevas.length)],
          ["Esperando respuesta", String(esperando.length)],
          ["Trabajos en curso", String(enCurso.length)],
          ["Por cobrar", pesos(porCobrar)],
        ].map(([nombre, valor]) => (
          <div key={nombre} className="rounded-2xl border border-linea bg-superficie p-4">
            <dt className="text-xs text-tinta-suave">{nombre}</dt>
            <dd className="font-titulo text-xl font-bold tabular-nums">{valor}</dd>
          </div>
        ))}
      </dl>

      <Seccion titulo="Solicitudes nuevas">
        {nuevas.length === 0 ? (
          <p className="text-tinta-suave">No hay solicitudes por responder.</p>
        ) : (
          <div className="flex flex-col gap-4">{nuevas.map((s) => <SolicitudNueva key={s.id} sb={sb} solicitud={s} alCambiar={recargar} />)}</div>
        )}
      </Seccion>

      {esperando.length > 0 && (
        <Seccion titulo="Propuestas enviadas">
          <div className="flex flex-col gap-4">
            {esperando.map((s) => (
              <Tarjeta key={s.id}>
                <Cliente solicitud={s} />
                <p className="text-sm">{pesos(Number(s.propuesta_valor))} · {s.propuesta_dias} días · enviada el {fecha(s.propuesta_enviada_en ?? s.creado_en)}</p>
                <Chip tono="atencion">{textoEstadoSolicitud[s.estado]}</Chip>
              </Tarjeta>
            ))}
          </div>
        </Seccion>
      )}

      <Seccion titulo="Trabajos en curso">
        {enCurso.length === 0 ? (
          <p className="text-tinta-suave">Cuando un cliente acepte una propuesta, el trabajo aparece aquí.</p>
        ) : (
          <div className="flex flex-col gap-4">{enCurso.map((t) => <TrabajoAdmin key={t.id} sb={sb} trabajo={t} alCambiar={recargar} />)}</div>
        )}
      </Seccion>

      {terminados.length > 0 && (
        <Seccion titulo="Completados y cancelados">
          <div className="flex flex-col gap-4">{terminados.map((t) => <TrabajoAdmin key={t.id} sb={sb} trabajo={t} alCambiar={recargar} />)}</div>
        </Seccion>
      )}
    </Pagina>
  );
}

function Cliente({ solicitud: s }: { solicitud: Solicitud }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 className="font-titulo font-semibold tracking-[-0.015em]">{s.perfiles?.nombre ?? "Cliente"}{s.perfiles?.empresa ? ` · ${s.perfiles.empresa}` : ""}</h3>
        <p className="text-sm text-tinta-suave">
          {nombreServicio(s.servicio)} · {fecha(s.creado_en)}
          {s.perfiles?.telefono && <> · <a href={`tel:${s.perfiles.telefono}`} className="underline decoration-cielo decoration-2">{s.perfiles.telefono}</a></>}
        </p>
      </div>
    </div>
  );
}

function SolicitudNueva({ sb, solicitud: s, alCambiar }: { sb: SupabaseClient; solicitud: Solicitud; alCambiar: () => Promise<void> }) {
  const [detalle, setDetalle] = useState("");
  const [valor, setValor] = useState(0);
  const [dias, setDias] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const nDias = Number(dias);
    if (!detalle.trim()) return setError("Describe qué incluye la propuesta.");
    if (valor <= 0) return setError("Escribe el valor.");
    if (!Number.isInteger(nDias) || nDias < 1) return setError("Escribe el tiempo en días.");
    setEnviando(true);
    try {
      await proponer(sb, s.id, { detalle, valor, dias: nDias });
      await alCambiar();
    } catch (err) {
      setError(errorDe(err));
      setEnviando(false);
    }
  }

  async function cancelar() {
    if (!window.confirm("¿Cancelar esta solicitud? El cliente la verá como cancelada.")) return;
    setEnviando(true);
    try {
      await cancelarSolicitud(sb, s.id);
      await alCambiar();
    } catch (err) {
      setError(errorDe(err));
      setEnviando(false);
    }
  }

  return (
    <Tarjeta>
      <Cliente solicitud={s} />
      <p className="text-sm whitespace-pre-line">{s.descripcion}</p>
      <form onSubmit={enviar} noValidate className="flex flex-col gap-4 rounded-xl bg-fondo p-4">
        <AreaTexto etiqueta="Qué incluye la propuesta" value={detalle} onChange={(e) => setDetalle(e.target.value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoMonto etiqueta="Valor" valor={valor} onCambio={setValor} />
          <Campo etiqueta="Tiempo (días)" type="number" inputMode="numeric" min={1} value={dias} onChange={(e) => setDias(e.target.value)} />
        </div>
        <Fallo>{error}</Fallo>
        <div className="flex flex-wrap gap-3">
          <Boton type="submit" disabled={enviando}>{enviando ? "Un momento…" : "Enviar propuesta"}</Boton>
          <Boton variante="suave" disabled={enviando} onClick={cancelar}>Cancelar solicitud</Boton>
        </div>
      </form>
    </Tarjeta>
  );
}

function TrabajoAdmin({ sb, trabajo: t, alCambiar }: { sb: SupabaseClient; trabajo: Trabajo; alCambiar: () => Promise<void> }) {
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function hacer(accion: () => Promise<void>) {
    setError(null);
    setEnviando(true);
    try {
      await accion();
      await alCambiar();
    } catch (err) {
      setError(errorDe(err));
    } finally {
      setEnviando(false);
    }
  }

  async function nuevaEtapa(e: FormEvent) {
    e.preventDefault();
    if (!titulo.trim()) return setError("Ponle un nombre a la etapa.");
    await hacer(() => agregarEtapa(sb, t, titulo, descripcion));
    setTitulo("");
    setDescripcion("");
  }

  const todasAprobadas = t.etapas.length > 0 && t.etapas.every((e) => e.estado === "aprobada");

  return (
    <Tarjeta>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-titulo font-semibold tracking-[-0.015em]">{t.titulo}</h3>
          <p className="text-sm text-tinta-suave">{t.perfiles?.nombre ?? "Cliente"} · {nombreServicio(t.servicio)} · {pesos(Number(t.valor))}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {t.estado !== "en_curso" && <Chip tono="listo">{t.estado === "completado" ? "Completado" : "Cancelado"}</Chip>}
          <Chip tono={t.pagado ? "listo" : "atencion"}>{t.pagado ? "Pagado" : "Sin pagar"}</Chip>
        </div>
      </div>

      {t.etapas.length > 0 && (
        <ol className="flex flex-col gap-2">
          {t.etapas.map((e) => (
            <li key={e.id} className="flex flex-col gap-2 rounded-xl border border-linea p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold">{e.orden}. {e.titulo}</span>
                <div className="flex flex-wrap items-center gap-2">
                  <Chip tono={e.estado === "aprobada" ? "listo" : e.estado === "con_cambios" ? "atencion" : "neutro"}>{textoEstadoEtapa[e.estado]}</Chip>
                  {t.estado === "en_curso" && (e.estado === "pendiente" || e.estado === "con_cambios") && (
                    <Boton variante="suave" className="min-h-9! px-3! py-1!" disabled={enviando} onClick={() => hacer(() => enviarARevision(sb, e.id))}>
                      Enviar a revisión
                    </Boton>
                  )}
                </div>
              </div>
              {e.comentario_cliente && <p className="text-sm"><span className="font-semibold">El cliente dijo:</span> {e.comentario_cliente}</p>}
            </li>
          ))}
        </ol>
      )}

      {t.estado === "en_curso" && (
        <form onSubmit={nuevaEtapa} noValidate className="flex flex-col gap-3 rounded-xl bg-fondo p-4">
          <Campo etiqueta="Nueva etapa" placeholder="Ej.: Diseño de la página" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          <AreaTexto etiqueta="Qué va a revisar el cliente (opcional)" rows={2} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
          <Boton type="submit" variante="suave" disabled={enviando} className="w-fit">Agregar etapa</Boton>
        </form>
      )}

      <Fallo>{error}</Fallo>
      <div className="flex flex-wrap gap-3">
        <Boton variante="suave" disabled={enviando} onClick={() => hacer(() => cambiarTrabajo(sb, t.id, { pagado: !t.pagado }))}>
          {t.pagado ? "Marcar como no pagado" : "Marcar como pagado"}
        </Boton>
        {t.estado === "en_curso" && (
          <Boton
            disabled={enviando || !todasAprobadas}
            title={todasAprobadas ? undefined : "Se completa cuando el cliente aprueba todas las etapas"}
            onClick={() => hacer(() => cambiarTrabajo(sb, t.id, { estado: "completado" }))}
          >
            Marcar completado
          </Boton>
        )}
      </div>
    </Tarjeta>
  );
}
