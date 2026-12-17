import type { Metadata } from "next";
import PanelAdmin from "@/components/cuenta/PanelAdmin";

export const metadata: Metadata = {
  title: "Panel",
  robots: { index: false, follow: false },
};

export default function PaginaAdmin() {
  return <PanelAdmin />;
}
