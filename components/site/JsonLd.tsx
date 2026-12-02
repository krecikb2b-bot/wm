import { company, seo, services } from "@/content/site";

/**
 * Dane strukturalne tylko ze znanych pól. Dopóki nazwa firmy (A1) jest niepotwierdzona,
 * emitujemy wyłącznie WebPage; LocalBusiness pojawi się, gdy uzupełnimy content/site.ts.
 */
export function JsonLd() {
  const graph: Record<string, unknown>[] = [
    { "@type": "WebPage", name: seo.title, description: seo.description, inLanguage: "pl-PL" },
  ];
  if (company.name) {
    const biz: Record<string, unknown> = {
      "@type": "LocalBusiness",
      name: company.name,
      knowsAbout: services.map((s) => s.name),
    };
    if (company.url) biz.url = company.url;
    if (company.phone) biz.telephone = company.phone;
    if (company.email) biz.email = company.email;
    if (company.address) biz.address = company.address;
    if (company.area) biz.areaServed = company.area;
    graph.push(biz);
  }
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(
    /</g,
    "\\u003c",
  );
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
