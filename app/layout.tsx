import type { Metadata, Viewport } from "next";
import { company, seo } from "@/content/site";
import "./globals.css";

export const metadata: Metadata = {
  ...(company.url ? { metadataBase: new URL(company.url), alternates: { canonical: "/" } } : {}),
  title: seo.title,
  description: seo.description,
  openGraph: {
    type: "website",
    locale: "pl_PL",
    title: seo.title,
    description: seo.description,
    ...(company.name ? { siteName: company.name } : {}),
  },
  twitter: { card: "summary_large_image", title: seo.title, description: seo.description },
  // Do czasu uzupełnienia danych firmy (placeholdery) strona nie jest indeksowana.
  robots: company.name ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0B110D",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl">
      <body className="bg-forest-950 text-bone-100 antialiased">
        <a href="#main" className="skip-link">
          Przejdź do treści
        </a>
        {children}
      </body>
    </html>
  );
}
