import type { IdServicio } from "@/lib/servicios";

// Precios aproximados y beneficios de cada servicio. Los usan la página de Servicios, las preguntas frecuentes
// y el Asistente LymunArt, así todos dicen lo mismo. Son orientativos: el valor final siempre sale de la propuesta que prepara LymunArt.
//
// Cómo se definieron (diciembre de 2026): precios parecidos a los de estudios pequeños de Bogotá que venden
// por Instagram, compitiendo por lo que va incluido y no por ser el más barato. Revísalos cuando cambies
// tus tarifas o cada año. Valores en pesos colombianos (COP).
//
// Regla: lo que se hace a la medida (apps, automatización y sistemas propios) solo muestra "desde" con la opción
// más sencilla, y lo demás va "a tu medida". Nunca un tope alto: asusta antes de entender el proyecto.
export const ACTUALIZADO = "diciembre de 2026";

type Opcion = { opcion: string; rango: string };

export const precios: Record<IdServicio, Opcion[]> = {
  mantenimiento: [
    { opcion: "Mantenimiento preventivo (limpieza física y de software)", rango: "$50.000 a $90.000 por equipo" },
    { opcion: "Formateo e instalación", rango: "$70.000 a $120.000 por equipo" },
    { opcion: "Reparación", rango: "según el diagnóstico, repuestos aparte" },
  ],
  "paginas-web": [
    { opcion: "Página de presentación (una sola sección, con botón de WhatsApp)", rango: "$400.000 a $600.000" },
    { opcion: "Página de empresa de 4 a 8 secciones", rango: "$700.000 a $1.200.000" },
    { opcion: "Tienda en línea con catálogo, fotos y precios", rango: "$800.000 a $1.500.000" },
    {
      opcion: "Página con ventas, reservas o inscripciones en línea, cuentas para tus clientes y un panel para manejarlo todo",
      rango: "desde $1.200.000",
    },
  ],
  apps: [
    { opcion: "App sencilla (catálogo, información, pocas pantallas)", rango: "desde $5.000.000" },
    { opcion: "App con usuarios, pagos o notificaciones", rango: "cotización a tu medida" },
    { opcion: "App grande (varios tipos de usuario, tiempo real)", rango: "cotización a tu medida" },
  ],
  automatizacion: [
    { opcion: "Automatizar un proceso (por ejemplo, citas, pedidos o un reporte)", rango: "desde $1.200.000" },
    { opcion: "Sistema propio (inventario, pedidos, citas y reportes juntos)", rango: "desde $3.000.000" },
  ],
};

// Lo que se hace a la medida lleva esta nota debajo de sus precios.
export const notaPrecio: Partial<Record<IdServicio, string>> = {
  apps: "Cada app es distinta. Cuéntanos tu idea, la revisamos y te enviamos una cotización hecha para tu negocio.",
  automatizacion: "Cada negocio trabaja diferente. Cuéntanos cómo lo haces hoy, lo revisamos y te enviamos una cotización hecha para ti.",
};

// Lo que el cliente recibe además del trabajo. Solo promesas que LymunArt cumple de verdad.
// El texto antes de los dos puntos es el título corto que muestra la página.
export const beneficios = {
  // Páginas web, apps y automatización
  proyectos: [
    "5 meses de soporte gratis después de la entrega: si necesitas un cambio pequeño o tienes una duda, te ayudamos.",
    "Todo queda a tu nombre: el código, los datos, el dominio y los accesos. Si un día quieres cambiar de proveedor, te llevas todo.",
    "Propuesta clara antes de empezar: recibes por escrito lo que incluye, el tiempo y el valor, y tú decides si seguimos.",
    "Apruebas cada etapa antes de seguir: nada se publica sin tu visto bueno.",
    "Tu cuenta en lymunart.com: ves la propuesta, el avance de cada etapa y lo que falta, sin tener que preguntar por chat.",
    "Sin mensualidades de LymunArt: pagas el proyecto una vez. Solo el dominio y el alojamiento se renuevan cada año, a tu nombre.",
  ],
  mantenimiento: [
    "Servicio a domicilio en Bogotá: vamos a tu casa u oficina.",
    "Respaldo de tu información incluido: antes de tocar el equipo guardamos una copia de tus archivos.",
    "Garantía de 30 días: si el mismo problema vuelve, lo arreglamos sin costo.",
  ],
  todos: [
    `Quien hace 3 servicios con LymunArt gana acceso a LymunArt Dev: prioridad en las entregas, sistemas a la medida y asesoría tecnológica.`,
  ],
};

// Costos que no son de LymunArt y el cliente paga directamente, a su nombre.
export const costosAparte = [
  "Dominio y alojamiento de páginas y apps: se pagan cada año, a nombre del cliente (un dominio .com cuesta alrededor de $60.000 al año).",
  "Publicar en las tiendas: Google Play cobra 25 dólares una sola vez y Apple 99 dólares al año, a nombre del cliente.",
];
