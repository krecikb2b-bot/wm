import { faq, process, projects, services, tbc } from "@/content/site";
import { Reveal } from "./Reveal";

const pad = (n: number) => String(n).padStart(2, "0");

function SectionHead({
  id,
  label,
  title,
  children,
}: {
  id: string;
  label: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="max-w-3xl">
      <p data-reveal className="label text-olive-400">
        {label}
      </p>
      <h2 id={id} data-reveal className="font-display text-act text-bone-100 mt-4 text-balance">
        {title}
      </h2>
      {children && (
        <div data-reveal className="text-body mt-5 text-stone-300">
          {children}
        </div>
      )}
    </header>
  );
}

const sectionCls = "bg-forest-900 relative scroll-mt-16 px-5 py-20 sm:px-10 md:py-32 lg:px-20";

export function Services() {
  return (
    <section id="uslugi" aria-labelledby="uslugi-title" className={sectionCls}>
      <Reveal className="mx-auto max-w-6xl">
        <SectionHead id="uslugi-title" label="Usługi" title="Czym się zajmujemy">
          <p>Jedna firma od pierwszego cięcia do ostatniego nasadzenia.</p>
          <p className="mt-2 text-sm">
            {tbc("pełny zakres usług, praca własna / podwykonawcy (OPEN_QUESTIONS B1–B10)")}
          </p>
        </SectionHead>
        <ol className="border-forest-800 mt-12 border-t">
          {services.map((s, i) => (
            <li
              key={s.name}
              data-reveal
              className="border-forest-800 grid grid-cols-[3rem_1fr] gap-x-4 gap-y-1 border-b py-6 md:grid-cols-[4rem_1fr_1.4fr] md:items-baseline md:py-8"
            >
              <span className="label text-moss-600 tabular-nums md:row-span-1">{pad(i + 1)}</span>
              <h3 className="font-display text-h3 text-bone-100">{s.name}</h3>
              <p className="col-start-2 text-stone-300 md:col-start-3">{s.text}</p>
            </li>
          ))}
        </ol>
        <p data-reveal className="mt-10">
          <a href="#zapytanie" className="btn-primary">
            Zapytaj o wycenę
          </a>
        </p>
      </Reveal>
    </section>
  );
}

export function Process() {
  return (
    <section
      id="jak-pracujemy"
      aria-labelledby="jak-pracujemy-title"
      className={`${sectionCls} bg-forest-950`}
    >
      <Reveal className="mx-auto max-w-6xl">
        <SectionHead id="jak-pracujemy-title" label="Jak pracujemy" title="Od zapytania do odbioru">
          <p>{tbc("przebieg współpracy — do akceptacji przez właściciela")}</p>
        </SectionHead>
        <ol className="mt-12 grid gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {process.map((p, i) => (
            <li key={p.title} data-reveal className="border-moss-600 border-t pt-6">
              <span className="label text-olive-400 tabular-nums">Krok {pad(i + 1)}</span>
              <h3 className="font-display text-h3 text-bone-100 mt-3">{p.title}</h3>
              <p className="mt-3 text-stone-300">{p.text}</p>
            </li>
          ))}
        </ol>
      </Reveal>
    </section>
  );
}

export function Projects() {
  return (
    <section id="realizacje" aria-labelledby="realizacje-title" className={sectionCls}>
      <Reveal className="mx-auto max-w-6xl">
        <SectionHead id="realizacje-title" label="Realizacje" title="Wybrane realizacje">
          <p>
            Pokażemy tylko prawdziwe realizacje, opisane miejscem, rokiem i zakresem prac. Sekcja w
            przygotowaniu.
          </p>
        </SectionHead>
        <div className="mt-12 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <caption className="sr-only">Lista realizacji</caption>
            <thead className="label text-stone-300">
              <tr className="border-forest-800 border-b">
                <th scope="col" className="py-3 pr-4 font-normal">
                  Miejsce
                </th>
                <th scope="col" className="py-3 pr-4 font-normal">
                  Rok
                </th>
                <th scope="col" className="py-3 pr-4 font-normal">
                  Zakres
                </th>
                <th scope="col" className="py-3 font-normal">
                  Klient
                </th>
              </tr>
            </thead>
            <tbody className="text-bone-100">
              {projects.map((p, i) => (
                <tr key={i} data-reveal className="border-forest-800 border-b">
                  <td className="py-5 pr-4">{p.place}</td>
                  <td className="py-5 pr-4 text-stone-300">{p.year}</td>
                  <td className="py-5 pr-4 text-stone-300">{p.scope}</td>
                  <td className="py-5 text-stone-300">{p.client}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>
    </section>
  );
}

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className={`${sectionCls} bg-forest-950`}>
      <Reveal className="mx-auto max-w-4xl">
        <SectionHead id="faq-title" label="FAQ" title="Częste pytania" />
        <div className="border-forest-800 mt-12 border-t">
          {faq.map((f) => (
            <details key={f.q} data-reveal className="group border-forest-800 border-b">
              <summary className="text-bone-100 flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg [&::-webkit-details-marker]:hidden">
                {f.q}
                <span
                  aria-hidden
                  className="text-olive-400 text-2xl transition-transform group-open:rotate-45 motion-reduce:transition-none"
                >
                  +
                </span>
              </summary>
              <p className="max-w-2xl pb-6 text-stone-300">{f.a}</p>
            </details>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
