import Analisis from "@/components/finanzas/Analisis";

export const metadata = { title: "Análisis · Finanzas" };

// El contenido depende de la sesión de cada persona, que solo se conoce ya en el navegador
export const instant = false;

export default function Pagina() {
  return <Analisis />;
}
