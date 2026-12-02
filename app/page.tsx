import { acts, contactAct } from "@/content/site";
import {
  ActSection,
  Contact,
  Faq,
  Footer,
  JsonLd,
  Process,
  ProgressRail,
  Projects,
  Services,
  SiteHeader,
} from "@/components/site";

const chapters = [
  { anchor: "start", short: "Las" },
  { anchor: "akt-wycinka", short: "Wycinka" },
  { anchor: "akt-ziemia", short: "Ziemia" },
  { anchor: "akt-teren", short: "Teren" },
  { anchor: "akt-zielen", short: "Zieleń" },
  { anchor: "akt-park", short: "Park" },
  { anchor: contactAct.anchor, short: "Kontakt" },
];

export default function Home() {
  const [hero, ...story] = acts;
  return (
    <>
      <JsonLd />
      <SiteHeader />
      <ProgressRail chapters={chapters} />
      <main id="main" tabIndex={-1} className="outline-none">
        {hero && (
          <ActSection act={hero} index={0} hero>
            <div className="mt-8 flex flex-wrap gap-3 md:justify-center">
              <a href="#zapytanie" className="btn-primary">
                Wycena
              </a>
              <a href="#akt-wycinka" className="btn-secondary">
                Zobacz, jak pracujemy <span aria-hidden>↓</span>
              </a>
            </div>
            <p className="mt-6 md:text-center">
              <a href="#uslugi" className="link-draw text-sm text-stone-300">
                Pomiń intro
              </a>
            </p>
            <div aria-hidden className="scroll-cue mt-10 hidden md:mx-auto md:block" />
          </ActSection>
        )}
        {story.map((act, i) => (
          <ActSection key={act.id} act={act} index={i + 1} />
        ))}
        <Services />
        <Process />
        <Projects />
        <Faq />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
