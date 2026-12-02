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

export default defineConfig({
  plugins: [wstrzyknijTresc()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        polityka: resolve(import.meta.dirname, 'polityka-prywatnosci.html'),
      },
    },
  },
});
