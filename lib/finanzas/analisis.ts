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

// Diezmo: lo que ya se entregó y lo que está apartado en una cuenta con "diezmo" en el nombre
export function resumenDiezmo(datos: Datos, mes: string) {
  const dados = datos.movimientos.filter((m) => m.tipo === "gasto" && m.categoria === DIEZMOS);
  const total = dados.reduce((s, m) => s + enPesos(m), 0);
  const delMes = dados.filter((m) => m.fecha.startsWith(mes)).reduce((s, m) => s + enPesos(m), 0);
  const cuentas = datos.cuentas.filter((c) => !c.archivada && /diezmo/i.test(c.nombre));
  const porDar = cuentas.reduce((s, c) => s + saldoCuenta(datos, c.id), 0);
  const entregas = [...dados].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const serie = Array.from({ length: 6 }, (_, i) => {
    const m = moverMes(mes, i - 5);
    return { mes: m, total: dados.filter((d) => d.fecha.startsWith(m)).reduce((s, d) => s + enPesos(d), 0) };
  });
  return { total, delMes, porDar, tieneCuenta: cuentas.length > 0, entregas, serie };
}
