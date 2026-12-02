import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import * as r from './src/ui/render.js';

// Adres strony (np. https://lukaszpawlik.pl) do canonical, og:url i og:image.
// Ustaw przy budowaniu: SITE_URL=https://... npm run build. Bez niego te tagi są pomijane.
const SITE_URL = process.env.SITE_URL || '';

// Wstrzykuje treść z src/config.js do HTML przy budowaniu (i w dev),
// żeby telefon, ceny, godziny i miejscowości były w HTML dla wyszukiwarek.
// Znaczniki w HTML: <!--@nazwa-->
function wstrzyknijTresc() {
  const bloki = {
    header: () => r.renderHeader(),
    stages: () => r.renderStages(),
    przebieg: () => r.renderPrzebieg(),
    sprzet: () => r.renderSprzet(),
    obszar: () => r.renderObszar(),
    faq: () => r.renderFaq(),
    kontakt: () => r.renderKontakt(),
    footer: () => r.renderFooter(),
    actionbar: () => r.renderActionBar(),
    polityka: () => r.renderPolityka(),
  };
  return {
    name: 'wstrzyknij-tresc',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const page = ctx.path.includes('polityka') ? 'polityka' : 'index';
        r.setPrefix(page === 'index' ? '' : './');
        return html
          .replace('<!--@head-->', r.renderHead({ siteUrl: SITE_URL, page }))
          .replace(/<!--@(\w+)-->/g, (m, name) => {
            if (!bloki[name]) throw new Error(`Nieznany blok w HTML: ${name}`);
            return bloki[name]();
          });
      },
    },
  };
}

// robots.txt i sitemap.xml przy budowaniu. Sitemap tylko z SITE_URL (potrzebuje pełnego adresu).
function robotsISitemap() {
  return {
    name: 'robots-sitemap',
    generateBundle() {
      const base = SITE_URL.replace(/\/$/, '');
      const dzis = new Date().toISOString().slice(0, 10);
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *
Allow: /
Disallow: /kontakt.php
${base ? `
Sitemap: ${base}/sitemap.xml
` : ''}`,
      });
      if (base)
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${base}/</loc><lastmod>${dzis}</lastmod></url>
  <url><loc>${base}/polityka-prywatnosci.html</loc><lastmod>${dzis}</lastmod></url>
</urlset>
`,
        });
    },
  };
}

export default defineConfig({
  plugins: [wstrzyknijTresc(), robotsISitemap()],
  build: {
    // Three.js + scena (journey.js) to jeden leniwy chunk ok. 210 KB gzip, ładowany dopiero po `load`
    // i tylko na urządzeniach, które udźwigną 3D. Pierwszy ekran go nie potrzebuje, więc limit podnosimy świadomie.
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        polityka: resolve(import.meta.dirname, 'polityka-prywatnosci.html'),
      },
    },
  },
});
