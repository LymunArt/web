"use client";

import { GRUPOS, resumenDiezmo, resumenGrupo, serieGrupo, suscripcionesDelMes, type IdGrupo } from "@/lib/finanzas/analisis";
import { gastosPorCategoria } from "@/lib/finanzas/calculos";
import { cop, fechaCorta, moverMes, nombreMes } from "@/lib/finanzas/formato";
import { useFinanzas } from "./Contexto";
import { SelectorMes, Subtitulo, Titulo, Vacio } from "./Ui";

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

function Diezmo() {
  const { datos, mes } = useFinanzas();
  const d = resumenDiezmo(datos, mes);
  if (d.total === 0 && !d.tieneCuenta) {
    return <Vacio titulo="Diezmo" texto='Registra tus diezmos con la categoría "Diezmos" y aquí verás cuánto has dado.' />;
  }
  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-linea bg-superficie p-5">
      <Subtitulo>Diezmo</Subtitulo>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-tinta-suave">Has dado en total</dt>
          <dd className="cifras font-titulo text-3xl font-semibold tracking-[-0.025em]">{cop(d.total)}</dd>
        </div>
        <div>
          <dt className="text-sm text-tinta-suave">Dado en <span className="capitalize">{nombreMes(mes, false)}</span></dt>
          <dd className="cifras font-titulo text-2xl font-semibold">{cop(d.delMes)}</dd>
        </div>
        {d.tieneCuenta && (
          <div>
            <dt className="text-sm text-tinta-suave">Apartado, por dar</dt>
            <dd className="cifras font-titulo text-2xl font-semibold">{cop(d.porDar)}</dd>
          </div>
        )}
      </dl>
      <BarrasMeses serie={d.serie} nombre="Diezmo dado" />
      {d.entregas.length > 0 && (
        <ul className="flex flex-col divide-y divide-linea text-sm">
          {d.entregas.slice(0, 6).map((m) => (
            <li key={m.id} className="flex justify-between gap-4 py-2">
              <span className="text-tinta-suave">{fechaCorta(m.fecha)}</span>
              <span className="cifras font-medium">{cop(m.monto)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Analisis() {
  const { datos, mes, setMes } = useFinanzas();
  const categorias = gastosPorCategoria(datos, mes).map((g) => ({ nombre: g.categoria, total: g.total }));
  const suscripciones = suscripcionesDelMes(datos, mes);
  const totalGastos = categorias.reduce((s, c) => s + c.total, 0);

  return (
    <>
      <Titulo accion={<SelectorMes mes={mes} onCambio={setMes} />}>Análisis</Titulo>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {GRUPOS.map((g) => <TarjetaGrupo key={g.id} id={g.id} />)}
      </div>

      <section className="mt-10">
        <Subtitulo>¿En qué se te fue la plata?</Subtitulo>
        {categorias.length === 0 ? (
          <p className="text-tinta-suave">No hay gastos este mes.</p>
        ) : (
          <>
            <p className="cifras mb-4 text-tinta-suave">Gastaste {cop(totalGastos)} en {nombreMes(mes, false)}, sin contar pagos de deudas ni lo que pasaste entre tus cuentas.</p>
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
        <Diezmo />
      </div>
    </>
  );
}
