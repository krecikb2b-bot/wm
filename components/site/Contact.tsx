"use client";
import { useRef, useState } from "react";
import { ActBackground } from "@/components/visual";
import {
  clientTypes,
  company,
  contactAct,
  display,
  phoneHref,
  services,
  tbc,
} from "@/content/site";
import { gsap, useGSAP, MOTION_OK } from "./gsap";

const field =
  "bg-forest-950/70 border-forest-800 text-bone-100 placeholder:text-stone-300/60 focus:border-olive-400 mt-2 block w-full rounded-[2px] border px-4 py-3 text-base outline-none";

/**
 * Akt 07 — Kontakt. Formularz bez backendu (output: export): składa wiadomość i otwiera
 * program pocztowy (mailto:). Dane nie są nigdzie wysyłane przez stronę.
 */
export function Contact() {
  const sectionRef = useRef<HTMLElement>(null);
  const [status, setStatus] = useState<string | null>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;
      const mm = gsap.matchMedia();
      mm.add(
        MOTION_OK,
        () => {
          gsap.fromTo(
            gsap.utils.toArray<HTMLElement>("[data-reveal]", section),
            { opacity: 0, y: 24 },
            {
              opacity: 1,
              y: 0,
              ease: "none",
              stagger: 0.05,
              scrollTrigger: { trigger: section, start: "top 80%", end: "top 25%", scrub: 0.6 },
            },
          );
        },
        section,
      );
      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const d = new FormData(form);
    const chosen = d.getAll("usluga").map(String);
    const lines = [
      `Kim jestem: ${d.get("typ") ?? ""}`,
      `Czego dotyczy: ${chosen.length ? chosen.join(", ") : "—"}`,
      `Lokalizacja: ${d.get("lokalizacja") ?? ""}`,
      `Termin: ${d.get("termin") || "—"}`,
      "",
      `Opis:`,
      `${d.get("opis") ?? ""}`,
      "",
      `Imię i nazwisko / firma: ${d.get("imie") ?? ""}`,
      `Kontakt zwrotny: ${d.get("kontakt") ?? ""}`,
    ];
    if (!company.email) {
      setStatus(
        `Formularz zacznie działać po uzupełnieniu adresu e-mail firmy ${tbc("e-mail do zapytań")}. Treść zapytania nie została wysłana.`,
      );
      return;
    }
    const subject = `Zapytanie o wycenę — ${d.get("lokalizacja") ?? ""}`;
    window.location.href = `mailto:${company.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
    setStatus(
      `Otwieramy Twój program pocztowy z gotową wiadomością. Odpowiadamy w ciągu ${tbc("czas odpowiedzi")}.`,
    );
  }

  return (
    <section
      ref={sectionRef}
      id={contactAct.anchor}
      data-act-index={6}
      aria-labelledby="kontakt-title"
      className="relative scroll-mt-16"
    >
      <ActBackground act={contactAct.id} trigger={sectionRef} />
      <div aria-hidden className="bg-forest-950/60 pointer-events-none absolute inset-0" />
      <div className="relative z-10 mx-auto grid max-w-6xl gap-14 px-5 py-24 sm:px-10 md:py-36 lg:grid-cols-[1fr_1.2fr] lg:px-20">
        <div>
          <p data-reveal className="label text-stone-300">
            {contactAct.label}
          </p>
          <h2
            id="kontakt-title"
            data-reveal
            className="font-display text-act text-bone-100 mt-4 text-balance"
          >
            {contactAct.title}
          </h2>
          <p data-reveal className="text-body mt-5 max-w-md text-stone-300">
            {contactAct.text}
          </p>
          <dl data-reveal className="mt-10 space-y-5 text-stone-300">
            <div>
              <dt className="label">Telefon</dt>
              <dd className="text-bone-100 mt-1 text-xl">
                {phoneHref ? (
                  <a href={phoneHref} className="link-draw">
                    {display.phone}
                  </a>
                ) : (
                  display.phone
                )}
              </dd>
            </div>
            <div>
              <dt className="label">E-mail</dt>
              <dd className="text-bone-100 mt-1 text-xl break-words">
                {company.email ? (
                  <a href={`mailto:${company.email}`} className="link-draw">
                    {company.email}
                  </a>
                ) : (
                  display.email
                )}
              </dd>
            </div>
            <div>
              <dt className="label">Godziny</dt>
              <dd className="mt-1">{display.hours}</dd>
            </div>
            <div>
              <dt className="label">Obszar działania</dt>
              <dd className="mt-1">{display.area}</dd>
            </div>
          </dl>
        </div>

        <form
          id="zapytanie"
          data-reveal
          noValidate
          onSubmit={onSubmit}
          aria-labelledby="zapytanie-title"
          className="bg-forest-950/80 border-forest-800 scroll-mt-20 rounded-[2px] border p-5 sm:p-8"
        >
          <h3 id="zapytanie-title" className="font-display text-h3 text-bone-100">
            Zapytanie o wycenę
          </h3>

          <fieldset className="mt-6">
            <legend className="label text-stone-300">Kim jesteś</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {clientTypes.map((t, i) => (
                <label key={t} className="chip">
                  <input
                    type="radio"
                    name="typ"
                    value={t}
                    defaultChecked={i === 0}
                    className="sr-only"
                  />
                  {t}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-6">
            <legend className="label text-stone-300">Czego dotyczy (możesz wybrać kilka)</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {services.map((s) => (
                <label key={s.name} className="chip">
                  <input type="checkbox" name="usluga" value={s.name} className="sr-only" />
                  {s.name}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="block text-sm text-stone-300">
              Lokalizacja terenu *
              <input name="lokalizacja" required autoComplete="address-level2" className={field} />
            </label>
            <label className="block text-sm text-stone-300">
              Orientacyjny termin
              <input name="termin" className={field} placeholder="np. wiosna" />
            </label>
          </div>
          <label className="mt-5 block text-sm text-stone-300">
            Opis prac *
            <textarea name="opis" required rows={4} className={field} />
          </label>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <label className="block text-sm text-stone-300">
              Imię i nazwisko / firma *
              <input name="imie" required autoComplete="name" className={field} />
            </label>
            <label className="block text-sm text-stone-300">
              Telefon lub e-mail *
              <input name="kontakt" required autoComplete="email" className={field} />
            </label>
          </div>

          <p className="mt-5 text-xs text-stone-300">
            Wysłanie otwiera Twój program pocztowy. Administrator danych i zasady przetwarzania:{" "}
            {tbc("polityka prywatności")}.
          </p>
          <button type="submit" className="btn-primary mt-6 w-full justify-center sm:w-auto">
            Wyślij zapytanie
          </button>
          <p role="status" aria-live="polite" className="text-bone-100 mt-4 text-sm empty:hidden">
            {status}
          </p>
        </form>
      </div>
    </section>
  );
}
