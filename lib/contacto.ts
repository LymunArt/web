// Canales de atención. El asistente está activo desde la fase 3; WhatsApp llega cuando haya número de empresa.
// Cuando un canal se active, ponle su enlace en `href` y cambia `activo` a true.
export const canales = [
  {
    id: "asistente",
    titulo: "Asistente LymunArt",
    texto: "Cuéntale tu idea a cualquier hora. Te hará las preguntas necesarias y nos pasará tu solicitud.",
    activo: true,
    href: "/asistente",
  },
  {
    id: "whatsapp",
    titulo: "WhatsApp",
    texto: "Escríbenos directamente para hablar de tu proyecto con una persona.",
    activo: false,
    href: "",
  },
] as const satisfies readonly { id: string; titulo: string; texto: string; activo: boolean; href: string }[];
