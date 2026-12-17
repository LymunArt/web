import { enPesos, esAhorro, saldoCuenta } from "./calculos";
import { moverMes } from "./formato";
import type { Datos, Movimiento } from "./tipos";

// Un gasto hormiga es pequeño y se repite: comida, antojos o salidas que por separado no se sienten
export const TOPE_HORMIGA = 50_000;
const CATEGORIAS_HORMIGA = ["Alimentación", "Ocio"];

export const DIEZMOS = "Diezmos";

// Cada grupo responde una pregunta de la pantalla de análisis
export const GRUPOS = [
  { id: "comida", nombre: "Comida", ayuda: "Todo lo de Alimentación", es: (m: Movimiento) => m.categoria === "Alimentación" },
  {
    id: "hormiga",
    nombre: "Gastos hormiga",
    ayuda: `Comida y antojos de menos de ${TOPE_HORMIGA.toLocaleString("es-CO")} pesos`,
    es: (m: Movimiento) => CATEGORIAS_HORMIGA.includes(m.categoria) && enPesos(m) < TOPE_HORMIGA,
  },
  { id: "internet", nombre: "Compras por internet", ayuda: "Mercado Libre, Apple y otras tiendas en línea", es: (m: Movimiento) => m.categoria === "Compras por internet" },
  { id: "suscripciones", nombre: "Suscripciones y mensualidades", ayuda: "Apps, programas y servicios que se cobran solos", es: (m: Movimiento) => m.categoria === "Suscripciones" || m.categoria === "Celular e internet" },
] as const;

export type IdGrupo = (typeof GRUPOS)[number]["id"];

const gastosDelMes = (datos: Datos, mes: string) =>
  datos.movimientos.filter((m) => m.tipo === "gasto" && !esAhorro(m) && m.fecha.startsWith(mes));

export function resumenGrupo(datos: Datos, mes: string, id: IdGrupo) {
  const grupo = GRUPOS.find((g) => g.id === id)!;
  const lista = gastosDelMes(datos, mes).filter(grupo.es);
  return { total: lista.reduce((s, m) => s + enPesos(m), 0), cantidad: lista.length };
}

// Los últimos meses de un grupo, del más viejo al actual
export function serieGrupo(datos: Datos, mes: string, id: IdGrupo, meses = 6) {
  return Array.from({ length: meses }, (_, i) => {
    const m = moverMes(mes, i - meses + 1);
    return { mes: m, total: resumenGrupo(datos, m, id).total };
  });
}

// La comisión por cambio de moneda se suma al servicio que la causó
const nombreServicio = (m: Movimiento) =>
  m.descripcion.match(/^Comisión por cambio de moneda \((.+)\)$/)?.[1] ?? m.descripcion;

export function suscripcionesDelMes(datos: Datos, mes: string) {
  const grupo = GRUPOS.find((g) => g.id === "suscripciones")!;
  const totales = new Map<string, number>();
  for (const m of gastosDelMes(datos, mes).filter(grupo.es)) {
    const nombre = nombreServicio(m);
    totales.set(nombre, (totales.get(nombre) ?? 0) + enPesos(m));
  }
  return [...totales].map(([nombre, total]) => ({ nombre, total })).sort((a, b) => b.total - a.total);
}

export type TipoCategoria = "gasto" | "ingreso";

// Todas las categorías que tienen movimientos de ese tipo, de la que más mueve a la que menos
export function categoriasUsadas(datos: Datos, tipo: TipoCategoria) {
  const totales = new Map<string, number>();
  for (const m of datos.movimientos) {
    if (m.tipo !== tipo || (tipo === "gasto" && esAhorro(m))) continue;
    totales.set(m.categoria, (totales.get(m.categoria) ?? 0) + enPesos(m));
  }
  return [...totales].sort((a, b) => b[1] - a[1]).map(([categoria]) => categoria);
}

// Gastos o ingresos por categoría en un mes, o en todo el historial si no se da mes
export function totalesPorCategoria(datos: Datos, tipo: TipoCategoria, mes?: string) {
  const totales = new Map<string, number>();
  for (const m of datos.movimientos) {
    if (m.tipo !== tipo || (tipo === "gasto" && esAhorro(m)) || (mes && !m.fecha.startsWith(mes))) continue;
    totales.set(m.categoria, (totales.get(m.categoria) ?? 0) + enPesos(m));
  }
  return [...totales].map(([nombre, total]) => ({ nombre, total })).sort((a, b) => b.total - a.total);
}

// Cualquier categoría: cuánto suma en total, en el mes, en promedio por mes, y sus últimos movimientos
export function resumenCategoria(datos: Datos, tipo: TipoCategoria, categoria: string, mes: string) {
  const lista = datos.movimientos.filter((m) => m.tipo === tipo && m.categoria === categoria);
  const suma = (l: Movimiento[]) => l.reduce((s, m) => s + enPesos(m), 0);
  const total = suma(lista);
  const delMes = suma(lista.filter((m) => m.fecha.startsWith(mes)));
  const meses = new Set(lista.map((m) => m.fecha.slice(0, 7)));
  const ultimos = [...lista].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const serie = Array.from({ length: 6 }, (_, i) => {
    const m = moverMes(mes, i - 5);
    return { mes: m, total: suma(lista.filter((d) => d.fecha.startsWith(m))) };
  });
  // El diezmo además puede estar apartado en una cuenta con "diezmo" en el nombre
  const cuentasDiezmo = categoria === DIEZMOS ? datos.cuentas.filter((c) => !c.archivada && /diezmo/i.test(c.nombre)) : [];
  const apartado = cuentasDiezmo.length ? cuentasDiezmo.reduce((s, c) => s + saldoCuenta(datos, c.id), 0) : null;
  return { total, delMes, cantidad: lista.length, promedio: meses.size ? total / meses.size : 0, ultimos, serie, apartado };
}
