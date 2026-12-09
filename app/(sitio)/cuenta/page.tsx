import type { Metadata } from "next";
import PanelCliente from "@/components/cuenta/PanelCliente";

export const metadata: Metadata = {
  title: "Tu cuenta",
  description: "Pide servicios a LymunArt, revisa las propuestas y aprueba cada etapa de tu proyecto.",
  robots: { index: false, follow: false },
};

export default function PaginaCuenta() {
  return <PanelCliente />;
}
