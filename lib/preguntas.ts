import { precios } from "@/lib/precios";

const rango = (texto: string) => texto.replace(" a ", " y ");

// Preguntas frecuentes. Se muestran en la página de inicio y en Servicios.
// Solo respuestas que LymunArt cumple de verdad; si cambia una promesa, cámbiala también en lib/precios.ts.
export const preguntas = [
  {
    pregunta: "¿Cuánto cuesta?",
    respuesta:
      `Depende de lo que necesites. Como referencia, una página de presentación está entre ${rango(precios["paginas-web"][0].rango)}, una tienda en línea entre ${rango(precios["paginas-web"][2].rango)}, y un mantenimiento preventivo entre ${rango(precios.mantenimiento[0].rango)}. Lo que hacemos a la medida, como apps y sistemas propios, se cotiza después de revisar tu idea. El valor exacto te llega por escrito en la propuesta, antes de empezar.`,
  },
  {
    pregunta: "¿Tengo que pagar una mensualidad?",
    respuesta:
      "No a LymunArt: pagas el proyecto una vez. Lo único que se renueva cada año es el dominio (tunegocio.com) y el alojamiento de la página, y quedan a tu nombre.",
  },
  {
    pregunta: "¿De quién es la página, la app o el sistema?",
    respuesta:
      "Tuyo. El código, los datos, el dominio y los accesos quedan a tu nombre. Si un día quieres trabajar con otra persona, te llevas todo sin pedirle permiso a nadie.",
  },
  {
    pregunta: "¿Y si después de la entrega necesito ayuda?",
    respuesta:
      "Las páginas, apps y automatizaciones tienen 5 meses de soporte gratis después de la entrega: si necesitas un cambio pequeño o tienes una duda, escríbenos a soporte@lymunart.com y te ayudamos. El mantenimiento de equipos tiene garantía de 30 días.",
  },
  {
    pregunta: "¿Cómo sé en qué va mi proyecto?",
    respuesta:
      "Desde tu cuenta en lymunart.com ves la propuesta, cada etapa y lo que falta. Cuando una etapa está lista, la revisas y la apruebas o pides cambios ahí mismo, sin tener que preguntar por chat.",
  },
  {
    pregunta: "¿Puedo cambiar algo en la mitad del proyecto?",
    respuesta:
      "Sí. Apruebas cada etapa antes de seguir, así que puedes pedir cambios en el camino. Si quieres algo que no estaba en la propuesta, te decimos antes cuánto cambia el tiempo y el valor, y tú decides.",
  },
  {
    pregunta: "¿Van a domicilio?",
    respuesta:
      "Sí, para el mantenimiento de equipos en Bogotá: vamos a tu casa u oficina. Antes de tocar el equipo guardamos una copia de tus archivos, y tienes garantía de 30 días.",
  },
  {
    pregunta: "¿Qué es LymunArt Dev?",
    respuesta:
      "Un área exclusiva para quienes ya confían en nosotros: cuando completas 3 servicios con LymunArt ganas acceso, con prioridad en las entregas, sistemas a la medida y asesoría tecnológica para planear lo que sigue.",
  },
] as const;
