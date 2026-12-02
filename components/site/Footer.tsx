import { display, nav, tbc } from "@/content/site";

export function Footer() {
  return (
    <footer className="bg-forest-950 border-forest-800 border-t px-5 pt-14 pb-28 text-sm text-stone-300 sm:px-10 sm:pb-14 lg:px-20">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-3">
        <div>
          <p className="font-display text-bone-100 text-lg">{display.name}</p>
          <p className="mt-3">{display.address}</p>
          <p className="mt-1">NIP: {display.nip}</p>
        </div>
        <nav aria-label="Stopka">
          <ul className="space-y-2">
            {nav.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="link-draw hover:text-bone-100">
                  {n.label}
                </a>
              </li>
            ))}
            <li>{tbc("polityka prywatności")}</li>
          </ul>
        </nav>
        <div className="space-y-3">
          <p>
            Część kadrów na stronie to wizualizacje.{" "}
            {tbc("oznaczanie wizualizacji AI (OPEN_QUESTIONS E4)")}
          </p>
          <p>
            © {new Date().getFullYear()} {display.name}
          </p>
        </div>
      </div>
    </footer>
  );
}
