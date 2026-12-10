import Revelar from "@/components/Revelar";
import { beneficios } from "@/lib/precios";

// Lo que el cliente recibe además del trabajo, al lado de los precios para que no se lean solos.
const separar = (b: string) => {
  const i = b.indexOf(": ");
  return i === -1 ? { titulo: b, texto: "" } : { titulo: b.slice(0, i), texto: b.charAt(i + 2).toUpperCase() + b.slice(i + 3) };
};

function Lista({ titulo, items }: { titulo: string; items: readonly string[] }) {
  return (
    <div className="flex flex-col gap-5">
      <h3 className="text-sm font-semibold text-tinta-suave">{titulo}</h3>
      <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {items.map((b) => {
          const { titulo, texto } = separar(b);
          return (
            <li key={b} className="flex items-start gap-3">
              <svg viewBox="0 0 20 20" className="mt-1 size-5 shrink-0" aria-hidden="true">
                <circle cx="10" cy="10" r="10" className="fill-naranja" />
                <path d="M6 10.2l2.6 2.6L14 7.4" fill="none" className="stroke-white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="flex flex-col gap-1">
                <span className="font-semibold">{titulo}</span>
                {texto && <span className="text-tinta-suave">{texto}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function Beneficios() {
  return (
    <section aria-labelledby="titulo-beneficios" className="border-t border-linea bg-superficie">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-20 sm:px-6 md:py-28">
        <Revelar className="flex max-w-2xl flex-col gap-4">
          <h2 id="titulo-beneficios" className="font-titulo text-3xl leading-tight font-semibold tracking-[-0.025em] sm:text-[2.75rem]">
            Lo que ganas, además del trabajo
          </h2>
          <p className="text-lg text-tinta-suave">Va incluido en el precio. Sin costos escondidos.</p>
        </Revelar>
        <Revelar className="flex flex-col gap-14">
          <Lista titulo="En páginas web, apps y automatización" items={beneficios.proyectos} />
          <Lista titulo="En mantenimiento de equipos" items={beneficios.mantenimiento} />
        </Revelar>
      </div>
    </section>
  );
}
