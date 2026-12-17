// Opciones del menú principal. Cada una tiene su propia página (SEO y sitelinks de Google).
// LymunArt Dev no va aquí: se enlaza solo desde el footer.
export const enlacesPrincipales = [
  { href: "/servicios", texto: "Servicios" },
  { href: "/lo-propio", texto: "Lo propio" },
  { href: "/como-trabajamos", texto: "Cómo trabajamos" },
] as const;

// El botón principal lleva al asistente; el pie de página sigue enlazando la página de contacto
export const enlaceContacto = { href: "/asistente", texto: "Cuéntanos tu idea" } as const;
