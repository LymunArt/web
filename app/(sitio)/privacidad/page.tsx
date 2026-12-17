import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RESPONSABLE, VERSION_POLITICA } from "@/lib/privacidad";

export const metadata: Metadata = {
  title: "Política de tratamiento de datos",
  description: "Cómo LymunArt recoge, usa y protege tus datos personales, y cómo ejercer tus derechos (Ley 1581 de 2012).",
};

// Fecha en texto fijo: con Cache Components no se puede leer la hora del servidor al renderizar
const VIGENTE_DESDE = "10 de diciembre de 2026";

function Apartado({ titulo, id, children }: { titulo: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-24 flex-col gap-3">
      <h2 className="font-titulo text-xl font-semibold tracking-[-0.02em]">{titulo}</h2>
      {children}
    </section>
  );
}

const correo = (
  <a href={`mailto:${RESPONSABLE.correo}`} className="font-semibold underline decoration-cielo decoration-2 underline-offset-2">
    {RESPONSABLE.correo}
  </a>
);

export default function PaginaPrivacidad() {
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-10 px-4 pt-14 pb-24 leading-relaxed sm:px-6 md:pt-20 [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
      <header className="flex flex-col gap-3">
        <h1 className="font-titulo text-[clamp(2rem,5vw,3rem)] leading-[1.05] font-bold tracking-[-0.035em]">
          Política de tratamiento de datos personales
        </h1>
        <p className="text-tinta-suave">Vigente desde el {VIGENTE_DESDE} · Versión {VERSION_POLITICA}</p>
      </header>

      <p className="text-lg text-tinta-suave">
        En LymunArt creemos que lo tuyo es tuyo, también tus datos. Aquí te contamos qué datos recogemos, para qué, y cómo
        puedes conocerlos, corregirlos o pedir que los borremos, según la Ley 1581 de 2012 y sus decretos reglamentarios.
      </p>

      <Apartado titulo="1. Quién es el responsable">
        <ul>
          <li>{RESPONSABLE.nombre}, persona natural que opera con el nombre comercial {RESPONSABLE.marca}.</li>
          <li>Matrícula mercantil n.º {RESPONSABLE.matricula}, Cámara de Comercio de Bogotá.</li>
          <li>Domicilio: {RESPONSABLE.ciudad}.</li>
          <li>Correo para todo lo relacionado con tus datos: {correo}</li>
        </ul>
      </Apartado>

      <Apartado titulo="2. Qué datos recogemos">
        <p>Cuando creas tu cuenta y nos pides un servicio:</p>
        <ul>
          <li>Tu correo electrónico, con el que entras a tu cuenta.</li>
          <li>Tu nombre y, si decides darlos, tu celular y el nombre de tu empresa o negocio.</li>
          <li>Lo que nos cuentas en tus solicitudes y comentarios, y las decisiones que tomas sobre propuestas y etapas.</li>
          <li>Lo que le escribes al Asistente LymunArt, el chat de la página, para poder responderte.</li>
          <li>El valor de los trabajos y si están pagados. No recibimos ni guardamos datos de tarjetas o cuentas bancarias.</li>
        </ul>
        <p>No pedimos datos sensibles ni datos de niñas, niños o adolescentes.</p>
      </Apartado>

      <Apartado titulo="3. Para qué los usamos">
        <ul>
          <li>Atender tus solicitudes, enviarte propuestas y llevar el avance de tus trabajos.</li>
          <li>Comunicarnos contigo sobre esos trabajos, por correo, teléfono o WhatsApp.</li>
          <li>Llevar el registro de tus servicios, incluido el acceso a LymunArt Dev.</li>
          <li>Cumplir obligaciones legales, contables y tributarias.</li>
        </ul>
        <p>No vendemos ni alquilamos tus datos, y no los usamos para publicidad de terceros.</p>
      </Apartado>

      <Apartado titulo="4. Dónde se guardan">
        <p>
          Tus datos se guardan en servicios de terceros que actúan como encargados del tratamiento: Supabase (base de datos y
          correos de inicio de sesión, con servidores en São Paulo, Brasil) y Vercel (alojamiento de la página). Esto implica
          una transmisión internacional de datos, que autorizas al aceptar esta política. Estos proveedores aplican medidas
          de seguridad y solo procesan los datos para prestarnos su servicio.
        </p>
        <p>
          Los mensajes que le escribes al Asistente LymunArt se envían a Anthropic (Estados Unidos), la empresa que provee la
          inteligencia artificial del asistente, solo para generar las respuestas. Anthropic no los usa para entrenar sus
          modelos. LymunArt no guarda la conversación: solo guarda la solicitud que tú decides enviar.
        </p>
        <p>Dentro de LymunArt solo el responsable puede ver los datos de todos los clientes. Cada cliente ve únicamente lo suyo.</p>
      </Apartado>

      <Apartado titulo="5. Tus derechos">
        <p>Como titular de tus datos puedes, en cualquier momento y sin costo:</p>
        <ul>
          <li>Conocer los datos que tenemos de ti.</li>
          <li>Actualizarlos y corregirlos.</li>
          <li>Pedir prueba de la autorización que nos diste.</li>
          <li>Saber cómo los hemos usado.</li>
          <li>Revocar tu autorización o pedir que los borremos, cuando no exista una obligación legal o contractual de conservarlos.</li>
          <li>Presentar quejas ante la Superintendencia de Industria y Comercio, después de haber hecho tu consulta o reclamo con nosotros.</li>
        </ul>
      </Apartado>

      <Apartado titulo="6. Cómo ejercerlos">
        <p>Escríbenos a {correo} con tu nombre, el correo de tu cuenta y lo que necesitas.</p>
        <ul>
          <li>Consultas: te respondemos en máximo 10 días hábiles. Si no alcanzamos, te avisamos el motivo y respondemos en máximo 5 días hábiles más.</li>
          <li>Reclamos (corregir, actualizar, borrar o revocar): te respondemos en máximo 15 días hábiles. Si no alcanzamos, te avisamos el motivo y respondemos en máximo 8 días hábiles más.</li>
        </ul>
      </Apartado>

      <Apartado titulo="7. Cuánto tiempo los guardamos">
        <p>
          Mientras tengas una cuenta o una relación comercial con LymunArt, y después durante el tiempo que exijan las normas
          contables y tributarias. Pasado ese tiempo, los borramos.
        </p>
      </Apartado>

      <Apartado titulo="8. Cookies y almacenamiento en tu navegador" id="cookies">
        <p>No usamos cookies de publicidad, de analítica ni de seguimiento, y no compartimos tu navegación con terceros. Solo guardamos en tu navegador lo necesario para que la página funcione:</p>
        <ul>
          <li>Tu preferencia de modo claro u oscuro.</li>
          <li>Tu sesión, si entras a tu cuenta, para que no tengas que volver a entrar en cada página.</li>
          <li>Que ya viste el aviso de cookies, para no mostrártelo otra vez.</li>
          <li>Tu conversación con el asistente, para que no se pierda si sales a abrir el enlace de tu correo. Se borra al empezar una conversación nueva o al enviar tu solicitud.</li>
        </ul>
        <p>
          Puedes borrar estos datos cuando quieras desde la configuración de tu navegador; solo tendrás que volver a elegir el
          tema y a entrar a tu cuenta. Como cualquier sitio web, nuestro proveedor de alojamiento (Vercel) recibe datos técnicos
          de cada visita, como la dirección IP, para entregar la página y protegerla de ataques.
        </p>
      </Apartado>

      <Apartado titulo="9. Cambios a esta política">
        <p>
          Si cambiamos esta política, publicaremos la nueva versión aquí con su fecha. Si el cambio afecta para qué usamos tus
          datos, te pediremos de nuevo tu autorización.
        </p>
      </Apartado>
    </article>
  );
}
