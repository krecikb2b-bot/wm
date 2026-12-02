"use client";
import { useRef } from "react";
import { ActBackground } from "@/components/visual";
import type { Act } from "@/content/site";
import { gsap, useGSAP, MOTION_OK } from "./gsap";

interface Props {
  act: Act;
  index: number;
  /** Dodatkowa treść (np. CTA w hero) */
  children?: React.ReactNode;
  hero?: boolean;
}

const zoneClass: Record<Act["zone"], string> = {
  center: "items-end justify-center text-left md:items-center md:text-center",
  "left-bottom": "items-end justify-start",
  "left-middle": "items-end justify-start md:items-center",
};

/**
 * Akt filmowy: wysoka sekcja z tłem (ActBackground) i treścią w sticky-kontenerze 100svh.
 * Brak pinowania przez JS i brak scroll-jackingu — tekst jest powiązany ze scrollem (scrub).
 */
export function ActSection({ act, index, children, hero = false }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const HeadingTag = hero ? "h1" : "h2";
  const center = act.zone === "center";

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;
      const mm = gsap.matchMedia();
      mm.add(
        MOTION_OK,
        () => {
          const items = gsap.utils.toArray<HTMLElement>("[data-reveal]", section);
          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: section,
              start: hero ? "top top" : "top 65%",
              end: "bottom bottom",
              scrub: 0.6,
            },
          });
          if (!hero) {
            tl.fromTo(
              items,
              { opacity: 0, y: 24 },
              { opacity: 1, y: 0, duration: 0.22, stagger: 0.04, ease: "power2.out" },
            );
          }
          tl.to({}, { duration: hero ? 0.6 : 0.5 });
          tl.to(items, { opacity: 0, y: -24, duration: 0.16, stagger: 0.02, ease: "power1.in" });
        },
        section,
      );
      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [hero] },
  );

  return (
    <section
      ref={sectionRef}
      id={act.anchor}
      data-act-index={index}
      aria-labelledby={`${act.anchor}-title`}
      className={`relative ${hero ? "h-[150svh]" : "h-[180svh]"}`}
    >
      <ActBackground act={act.id} trigger={sectionRef} />
      <div
        className={`act-content sticky top-0 z-10 flex h-svh px-5 pt-24 pb-28 sm:px-10 md:pb-20 lg:px-20 ${zoneClass[act.zone]}`}
      >
        {/* scrim pod tekstem (MOBILE_ART_DIRECTION: gradient od dołu) */}
        <div
          aria-hidden
          className="from-forest-950/85 via-forest-950/40 pointer-events-none absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-t to-transparent"
        />
        <div className={`relative max-w-3xl ${center ? "md:mx-auto" : ""}`}>
          <p data-reveal className="label text-stone-300">
            {act.label}
          </p>
          <HeadingTag
            id={`${act.anchor}-title`}
            data-reveal
            className={`font-display text-bone-100 mt-4 text-balance ${hero ? "text-hero" : "text-act"}`}
          >
            {act.title}
          </HeadingTag>
          <p
            data-reveal
            className={`text-body mt-5 max-w-xl text-pretty text-stone-300 ${center ? "md:mx-auto" : ""}`}
          >
            {act.text}
          </p>
          {act.points.length > 0 && (
            <ul
              data-reveal
              className={`text-bone-100 mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm ${center ? "md:justify-center" : ""}`}
            >
              {act.points.map((p) => (
                <li key={p} className="flex items-center gap-2">
                  <span aria-hidden className="bg-olive-400 inline-block h-px w-4" />
                  {p}
                </li>
              ))}
            </ul>
          )}
          {act.link && (
            <p data-reveal className="mt-6">
              <a href={act.link.href} className="link-draw text-bone-100 text-sm">
                {act.link.label} <span aria-hidden>→</span>
              </a>
            </p>
          )}
          {children && <div data-reveal>{children}</div>}
        </div>
      </div>
    </section>
  );
}
