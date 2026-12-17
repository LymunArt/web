// Correo para clientes que ya trabajan con LymunArt (alias en Zoho que llega al buzón de Andrés).
export const correoSoporte = "soporte@lymunart.com";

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
    id: "correo",
    titulo: correoSoporte,
    texto: "¿Ya trabajas con nosotros y necesitas ayuda? Escríbenos y te respondemos.",
    activo: true,
    href: `mailto:${correoSoporte}`,
  },
  {
    id: "whatsapp",
    titulo: "WhatsApp",
    texto: "Escríbenos directamente para hablar de tu proyecto con una persona.",
    activo: false,
    href: "",
  },
] as const satisfies readonly { id: string; titulo: string; texto: string; activo: boolean; href: string }[];
