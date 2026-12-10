import type { Metadata } from "next";
import Chat from "@/components/asistente/Chat";

export const metadata: Metadata = {
  title: "Asistente LymunArt",
  description:
    "Cuéntale a nuestro asistente qué necesitas para tu negocio: mantenimiento de equipos, página web, app o automatización. Te ayuda a preparar tu solicitud a cualquier hora.",
};

export default function PaginaAsistente() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-12 pb-24 sm:px-6 md:pt-16">
      <h1 className="mb-8 font-titulo text-[clamp(2rem,5vw,3rem)] leading-[1.05] font-bold tracking-[-0.035em]">Asistente LymunArt</h1>
      <Chat />
    </div>
  );
}
