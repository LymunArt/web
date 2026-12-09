"use client";

import { useState } from "react";
import { categoriasUsadas, GRUPOS, resumenCategoria, resumenGrupo, serieGrupo, suscripcionesDelMes, totalesPorCategoria, type IdGrupo, type TipoCategoria } from "@/lib/finanzas/analisis";
import { cop, fechaCorta, moverMes, nombreMes } from "@/lib/finanzas/formato";
import { useFinanzas } from "./Contexto";
import { Pildoras, Segmentado, SelectorMes, Subtitulo, Titulo } from "./Ui";

// Un solo tono para todas las barras: aquí el color no distingue series, solo muestra cuánto
const BARRA = "bg-cielo-tinta dark:bg-cielo";

const nombreCorto = (mes: string) => nombreMes(mes, false).slice(0, 3);

// Cómo cambió frente al mes pasado, siempre en palabras
function comparar(actual: number, anterior: number) {
  if (anterior <= 0) return actual > 0 ? "El mes pasado no hubo" : "Sin gastos aquí";
  const diferencia = actual - anterior;
  if (Math.abs(diferencia) < 1) return "Igual que el mes pasado";
  return `${cop(Math.abs(diferencia))} ${diferencia > 0 ? "más" : "menos"} que el mes pasado`;
}

// Barras verticales de los últimos meses. Cada barra muestra su valor al pasar el mouse o al enfocarla.
function BarrasMeses({ serie, nombre }: { serie: { mes: string; total: number }[]; nombre: string }) {
  const maximo = Math.max(...serie.map((s) => s.total), 1);
  return (
    <div>
      <div className="flex h-28 items-end gap-0.5 border-b border-linea">
        {serie.map((s, i) => {
          const ultimo = i === serie.length - 1;
          const etiqueta = `${nombre} en ${nombreMes(s.mes)}: ${cop(s.total)}`;
          return (
            <div key={i} tabIndex={0} aria-label={etiqueta} className="group relative flex h-full flex-1 items-end justify-center outline-offset-2">
              <div
                style={{ height: s.total > 0 ? `max(${(s.total / maximo) * 100}%, 4px)` : 0 }}
                className={`w-full max-w-9 rounded-t ${BARRA} ${ultimo ? "" : "opacity-55"}`}
              />
              <span role="tooltip" className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg border border-linea bg-superficie px-2 py-1 text-xs shadow-sm group-hover:block group-focus:block">
                <span className="capitalize">{nombreMes(s.mes)}</span> · <span className="cifras font-semibold">{cop(s.total)}</span>
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex gap-0.5" aria-hidden="true">
        {serie.map((s, i) => (
          <span key={i} className="flex-1 text-center text-xs capitalize text-tinta-suave">{nombreCorto(s.mes)}</span>
        ))}
      </div>
    </div>
  );
}

function TarjetaGrupo({ id }: { id: IdGrupo }) {
  const { datos, mes } = useFinanzas();
  const grupo = GRUPOS.find((g) => g.id === id)!;
  const { total, cantidad } = resumenGrupo(datos, mes, id);
  const anterior = resumenGrupo(datos, moverMes(mes, -1), id).total;
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-linea bg-superficie p-5">
      <div>
        <h3 className="font-semibold">{grupo.nombre}</h3>
        <p className="text-sm text-tinta-suave">{grupo.ayuda}</p>
      </div>
      <p className="cifras font-titulo text-3xl font-semibold tracking-[-0.025em]">{cop(total)}</p>
      <p className="cifras text-sm text-tinta-suave">
        {cantidad === 1 ? "1 gasto" : `${cantidad} gastos`} · {comparar(total, anterior)}
      </p>
      <BarrasMeses serie={serieGrupo(datos, mes, id)} nombre={grupo.nombre} />
    </section>
  );
}

// Barras horizontales ordenadas de mayor a menor: la lista misma es la tabla de valores
function Ranking({ filas }: { filas: { nombre: string; total: number }[] }) {
  const maximo = Math.max(...filas.map((f) => f.total), 1);
  return (
    <ul className="flex flex-col gap-3">
      {filas.map((f) => (
        <li key={f.nombre} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1">
          <span className="truncate text-sm font-medium">{f.nombre}</span>
          <span className="cifras text-right text-sm">{cop(f.total)}</span>
          <div className="col-span-2 h-2 rounded-full bg-linea/60" aria-hidden="true">
            <div style={{ width: `max(${(f.total / maximo) * 100}%, 4px)` }} className={`h-full rounded-full ${BARRA}`} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const VERBO: Record<TipoCategoria, { total: string; mes: string; nada: string }> = {
  gasto: { total: "Has gastado en total", mes: "Gastado en", nada: "Aún no hay gastos." },
  ingreso: { total: "Has recibido en total", mes: "Recibido en", nada: "Aún no hay ingresos." },
};

// Escoge cualquier categoría, de gastos o de ingresos, y mira cuánto lleva en total y mes a mes
function PorCategoria() {
  const { datos, mes } = useFinanzas();
  const [tipo, setTipo] = useState<TipoCategoria>("gasto");
  const usadas = categoriasUsadas(datos, tipo);
  const [elegida, setElegida] = useState<string | null>(null);
  const categoria = elegida && usadas.includes(elegida) ? elegida : usadas[0];

  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-linea bg-superficie p-5">
      <Subtitulo>Mira cualquier categoría</Subtitulo>
      <Segmentado
        etiqueta="Tipo"
        opciones={[{ valor: "gasto", nombre: "Gastos" }, { valor: "ingreso", nombre: "Ingresos" }]}
        valor={tipo}
        onCambio={(t) => { setTipo(t); setElegida(null); }}
      />
      {!categoria ? (
        <p className="text-tinta-suave">{VERBO[tipo].nada}</p>
      ) : (
        <>
          <Pildoras etiqueta="Categoría" opciones={usadas} valor={categoria} onCambio={setElegida} />
          <Detalle tipo={tipo} categoria={categoria} mes={mes} />
        </>
      )}
    </section>
  );
}

function Detalle({ tipo, categoria, mes }: { tipo: TipoCategoria; categoria: string; mes: string }) {
  const { datos } = useFinanzas();
  const r = resumenCategoria(datos, tipo, categoria, mes);
  return (
    <>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-sm text-tinta-suave">{VERBO[tipo].total}</dt>
          <dd className="cifras font-titulo text-3xl font-semibold tracking-[-0.025em]">{cop(r.total)}</dd>
        </div>
        <div>
          <dt className="text-sm text-tinta-suave">{VERBO[tipo].mes} <span className="capitalize">{nombreMes(mes, false)}</span></dt>
          <dd className="cifras font-titulo text-xl font-semibold">{cop(r.delMes)}</dd>
        </div>
        <div>
          <dt className="text-sm text-tinta-suave">Promedio por mes</dt>
          <dd className="cifras font-titulo text-xl font-semibold">{cop(r.promedio)}</dd>
        </div>
        {r.apartado !== null && (
          <div>
            <dt className="text-sm text-tinta-suave">Apartado, por dar</dt>
            <dd className="cifras font-titulo text-xl font-semibold">{cop(r.apartado)}</dd>
          </div>
        )}
      </dl>
      <BarrasMeses serie={r.serie} nombre={categoria} />
      <div>
        <p className="mb-1 text-sm text-tinta-suave">{r.cantidad === 1 ? "1 movimiento" : `${r.cantidad} movimientos`} · los más recientes</p>
        <ul className="flex flex-col divide-y divide-linea text-sm">
          {r.ultimos.slice(0, 8).map((m) => (
            <li key={m.id} className="flex items-baseline justify-between gap-4 py-2">
              <span className="min-w-0 truncate"><span className="text-tinta-suave">{fechaCorta(m.fecha)}</span> · {m.descripcion}</span>
              <span className="cifras shrink-0 font-medium">{cop(m.monto)}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export default function Analisis() {
  const { datos, mes, setMes } = useFinanzas();
  const [periodo, setPeriodo] = useState<"mes" | "todo">("mes");
  const categorias = totalesPorCategoria(datos, "gasto", periodo === "mes" ? mes : undefined);
  const suscripciones = suscripcionesDelMes(datos, mes);
  const totalGastos = categorias.reduce((s, c) => s + c.total, 0);

  return (
    <>
      <Titulo accion={<SelectorMes mes={mes} onCambio={setMes} />}>Análisis</Titulo>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {GRUPOS.map((g) => <TarjetaGrupo key={g.id} id={g.id} />)}
      </div>

      <section className="mt-10 flex flex-col gap-4">
        <Subtitulo>¿En qué se te fue la plata?</Subtitulo>
        <Segmentado
          etiqueta="Periodo"
          opciones={[{ valor: "mes", nombre: `En ${nombreMes(mes, false)}` }, { valor: "todo", nombre: "Todo el tiempo" }]}
          valor={periodo}
          onCambio={setPeriodo}
        />
        {categorias.length === 0 ? (
          <p className="text-tinta-suave">No hay gastos {periodo === "mes" ? "este mes" : "registrados"}.</p>
        ) : (
          <>
            <p className="cifras text-tinta-suave">
              Gastaste {cop(totalGastos)} {periodo === "mes" ? `en ${nombreMes(mes, false)}` : "en total"}, sin contar pagos de deudas ni lo que pasaste entre tus cuentas.
            </p>
            <Ranking filas={categorias} />
          </>
        )}
      </section>

      {suscripciones.length > 0 && (
        <section className="mt-10">
          <Subtitulo>Suscripciones y mensualidades del mes</Subtitulo>
          <Ranking filas={suscripciones} />
        </section>
      )}

      <div className="mt-10">
        <PorCategoria />
      </div>
    </>
  );
}
