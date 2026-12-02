"use client";
import { useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "./gsap";

interface Chapter {
  anchor: string;
  short: string;
}

/**
 * Licznik aktów 01–07 + pasek postępu.
 * Desktop: pionowa linia z punktami (prawa krawędź). Mobile: cienki pasek u góry.
 * Nie zmienia scrolla — tylko go odczytuje.
 */
export function ProgressRail({ chapters }: { chapters: Chapter[] }) {
  const [active, setActive] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const total = chapters.length;

  useGSAP(
    () => {
      const triggers: ScrollTrigger[] = [];
      document.querySelectorAll<HTMLElement>("[data-act-index]").forEach((el) => {
        const i = Number(el.dataset.actIndex);
        triggers.push(
          ScrollTrigger.create({
            trigger: el,
            start: "top center",
            end: "bottom center",
            onToggle: (self) => {
              if (self.isActive) setActive(i);
            },
          }),
        );
      });
      const setScale = gsap.quickSetter(barRef.current, "scaleX");
      triggers.push(
        ScrollTrigger.create({
          start: 0,
          end: "max",
          onUpdate: (self) => setScale(self.progress),
        }),
      );
      return () => triggers.forEach((t) => t.kill());
    },
    { scope: railRef },
  );

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div ref={railRef}>
      {/* pasek postępu całej strony */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5">
        <div ref={barRef} className="bg-olive-400 h-full origin-left scale-x-0" />
      </div>

      <nav
        aria-label="Rozdziały historii"
        className="fixed top-1/2 right-5 z-30 hidden -translate-y-1/2 flex-col items-end gap-4 lg:flex"
      >
        <p className="label text-stone-300 tabular-nums">
          <span className="text-bone-100">{pad(active + 1)}</span> / {pad(total)}
        </p>
        <ol className="border-moss-600 flex flex-col items-end gap-3 border-r pr-3">
          {chapters.map((c, i) => (
            <li key={c.anchor}>
              <a
                href={`#${c.anchor}`}
                aria-current={i === active ? "step" : undefined}
                className="group flex min-h-6 items-center gap-3"
              >
                <span
                  className={`label transition-opacity ${
                    i === active
                      ? "text-olive-400 opacity-100"
                      : "text-stone-300 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                  }`}
                >
                  {pad(i + 1)} {c.short}
                </span>
                <span
                  aria-hidden
                  className={`block size-2 rounded-full transition-colors ${
                    i === active ? "bg-olive-400" : "bg-stone-300/40 group-hover:bg-stone-300"
                  }`}
                />
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* mobile: licznik obok paska */}
      <p
        aria-hidden
        className="label bg-forest-950/70 fixed top-[4.5rem] left-5 z-30 rounded-sm px-2 py-0.5 text-stone-300 tabular-nums lg:hidden"
      >
        {pad(active + 1)} / {pad(total)}
      </p>
    </div>
  );
}
