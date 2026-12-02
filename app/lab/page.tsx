import type { Metadata } from "next";
import manifestJson from "@/public/seq/manifest.json";
import { Stage, type StageAct } from "@/components/story/Stage";
import { isSequenceManifest, pickActs } from "@/lib/sequence/manifest";

export const metadata: Metadata = {
  title: "Lab — silnik sekwencji",
  robots: { index: false, follow: false },
};

const LAB_ACTS = ["test-a", "test-b"] as const;

export default function LabPage() {
  if (!isSequenceManifest(manifestJson)) throw new Error("public/seq/manifest.json is invalid");
  const acts = pickActs(manifestJson, LAB_ACTS);

  const stageActs: StageAct[] = acts.map((act, i) => ({
    act,
    heightSvh: 300,
    blocks: [
      {
        offsetSvh: 20,
        label: `Akt testowy ${i + 1} — ${act.id}`,
        heading: i === 0 ? "Scroll w dół i w górę" : "Drugi akt bez restartu",
        body: `Sekwencja syntetyczna: ${act.frameCount} klatek. Numer klatki na obrazie powinien rosnąć przy przewijaniu w dół i maleć w górę. Pomarańczowy celownik = punkt ogniskowy (cover-fit).`,
      },
      {
        offsetSvh: 150,
        heading: "Tekst jest w HTML",
        body: "Canvas jest tylko tłem (aria-hidden). Ten akapit można zaznaczyć, przeczytać czytnikiem ekranu i zaindeksować.",
      },
    ],
  }));

  return (
    <main id="main">
      <header className="mx-auto flex min-h-svh max-w-2xl flex-col justify-center px-6 py-16">
        <p className="text-xs font-semibold tracking-[0.14em] text-olive-400 uppercase">
          Laboratorium · E4.3
        </p>
        <h1 className="mt-3 text-4xl leading-tight font-semibold sm:text-6xl">
          Prototyp silnika sekwencji obrazów
        </h1>
        <p className="mt-6 text-stone-300">
          Dwa akty testowe po {acts[0]?.frameCount ?? 0} klatek. Przewiń w dół. Parametry adresu:
        </p>
        <ul className="mt-3 space-y-1 font-mono text-sm text-stone-300">
          <li>
            <a className="text-ember-500 underline" href="?tier=A">
              ?tier=A
            </a>{" "}
            /{" "}
            <a className="text-ember-500 underline" href="?tier=B">
              ?tier=B
            </a>{" "}
            /{" "}
            <a className="text-ember-500 underline" href="?tier=C">
              ?tier=C
            </a>{" "}
            — wymuszenie tieru
          </li>
          <li>
            <a className="text-ember-500 underline" href="?fail=0.2">
              ?fail=0.2
            </a>{" "}
            — symulacja utraty 20% klatek (404)
          </li>
          <li>?debug=0 — ukrycie panelu diagnostycznego</li>
        </ul>
      </header>

      <Stage acts={stageActs} debug />

      <footer className="mx-auto flex min-h-svh max-w-2xl flex-col justify-center px-6 py-16">
        <h2 className="text-3xl font-semibold">Koniec części filmowej</h2>
        <p className="mt-4 text-stone-300">
          Tu w pełnej stronie zaczyna się część ofertowa w HTML. Przewiń w górę, aby sprawdzić
          odtwarzanie wstecz.
        </p>
      </footer>
    </main>
  );
}
