"use client";
import { useEffect, useRef, useState } from "react";
import { display, nav, phoneHref } from "@/content/site";

/** Link „Zadzwoń”: tel:, a gdy numer nieznany — kotwica do kontaktu. */
const callHref = phoneHref ?? "#kontakt";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);

  // Chowanie przy scrollu w dół, powrót przy scrollu w górę (CREATIVE_DIRECTION §5).
  useEffect(() => {
    let lastY = window.scrollY;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        const delta = y - lastY;
        if (Math.abs(delta) > 6) {
          setHidden(delta > 0 && y > 120);
          lastY = y;
        }
        setPastHero(y > window.innerHeight * 0.9);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    firstLink.current?.focus();
    const btn = menuBtn.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      btn?.focus();
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-within:translate-y-0 motion-reduce:transition-none ${
          hidden && !open ? "-translate-y-full" : "translate-y-0"
        }`}
      >
        <div className="from-forest-950/80 flex h-16 items-center justify-between gap-4 bg-gradient-to-b to-transparent px-5 sm:px-10 lg:px-20">
          <a
            href="#start"
            className="text-bone-100 font-display max-w-[45vw] truncate text-lg leading-none sm:max-w-none"
          >
            {display.name}
          </a>
          <nav aria-label="Główna" className="hidden lg:block">
            <ul className="flex items-center gap-7 text-sm text-stone-300">
              {nav.map((n) => (
                <li key={n.href}>
                  <a href={n.href} className="link-draw hover:text-bone-100">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-2">
            <a href={callHref} className="btn-secondary hidden sm:inline-flex">
              Zadzwoń
            </a>
            <a href="#zapytanie" className="btn-primary hidden sm:inline-flex">
              Wycena
            </a>
            <a href={callHref} className="btn-secondary sm:hidden" aria-label="Zadzwoń">
              <PhoneIcon />
            </a>
            <button
              ref={menuBtn}
              type="button"
              className="btn-secondary lg:hidden"
              aria-expanded={open}
              aria-controls="menu-mobilne"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? "Zamknij" : "Menu"}
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div
          id="menu-mobilne"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="bg-forest-950 fixed inset-0 z-40 flex flex-col px-5 pt-24 pb-10 sm:px-10 lg:hidden"
        >
          <nav aria-label="Menu mobilne">
            <ul className="font-display text-bone-100 space-y-5 text-4xl">
              {nav.map((n, i) => (
                <li key={n.href}>
                  <a ref={i === 0 ? firstLink : undefined} href={n.href} onClick={close}>
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-auto flex flex-col gap-3">
            <a href={callHref} onClick={close} className="btn-secondary justify-center">
              Zadzwoń · {display.phone}
            </a>
            <a href="#zapytanie" onClick={close} className="btn-primary justify-center">
              Zapytaj o wycenę
            </a>
          </div>
        </div>
      )}

      {/* Mobile: stały dolny pasek akcji po minięciu hero (MOBILE_ART_DIRECTION) */}
      <div
        className={`bg-forest-950/95 border-forest-800 fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-2 border-t px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] transition-transform duration-500 motion-reduce:transition-none sm:hidden ${
          pastHero && !open ? "translate-y-0" : "pointer-events-none translate-y-full"
        }`}
        aria-hidden={!pastHero || open}
      >
        <a
          href={callHref}
          tabIndex={pastHero ? 0 : -1}
          className="btn-secondary h-11 justify-center"
        >
          Zadzwoń
        </a>
        <a
          href="#zapytanie"
          tabIndex={pastHero ? 0 : -1}
          className="btn-primary h-11 justify-center"
        >
          Wycena
        </a>
      </div>
    </>
  );
}

function PhoneIcon() {
  return (
    <svg
      aria-hidden
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
    </svg>
  );
}
