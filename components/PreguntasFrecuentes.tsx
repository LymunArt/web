import Revelar from "@/components/Revelar";
import { preguntas } from "@/lib/preguntas";

// Las dudas que frenan a un cliente antes de escribir, respondidas a la vista.
// `paraGoogle` agrega los datos estructurados FAQPage: ponlo en una sola página para no duplicarlos.
export default function PreguntasFrecuentes({ paraGoogle = false }: { paraGoogle?: boolean }) {
  const datos = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: preguntas.map((p) => ({ "@type": "Question", name: p.pregunta, acceptedAnswer: { "@type": "Answer", text: p.respuesta } })),
  };

  return (
    <section aria-labelledby="titulo-preguntas" className="border-t border-linea">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 md:grid-cols-[1fr_1.6fr] md:gap-16 md:py-28">
        <Revelar className="flex flex-col gap-4">
          <h2 id="titulo-preguntas" className="font-titulo text-3xl leading-tight font-semibold tracking-[-0.025em] sm:text-[2.75rem]">
            Lo que nos preguntan
          </h2>
          <p className="text-lg text-tinta-suave">Antes de empezar, sin letra pequeña.</p>
        </Revelar>
        <Revelar>
          <div className="border-t border-linea">
            {preguntas.map((p) => (
              <details key={p.pregunta} className="group border-b border-linea">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-titulo text-lg font-semibold tracking-[-0.015em] [&::-webkit-details-marker]:hidden">
                  {p.pregunta}
                  <svg viewBox="0 0 20 20" className="size-5 shrink-0 text-naranja transition-transform duration-200 group-open:rotate-45" aria-hidden="true">
                    <path d="M10 4v12M4 10h12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </summary>
                <p className="max-w-2xl pb-5 leading-relaxed text-tinta-suave">{p.respuesta}</p>
              </details>
            ))}
          </div>
        </Revelar>
      </div>
      {paraGoogle && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datos).replace(/</g, "\u003c") }} />
      )}
    </section>
  );
}
