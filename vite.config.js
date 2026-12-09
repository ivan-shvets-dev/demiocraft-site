import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import * as parts from './site-parts.js';

// Páginas: index.html e as páginas de detalhe em português (demiocraft.pt), en/… em inglês (demiocraft.com).
// O Worker (worker/index.js) escolhe a versão pelo domínio e serve a inglesa na raiz do .com.
//
// 1. Peças comuns: <!--@head--> (que inclui <!--@time-->, o dia e a noite), <!--@header-->, <!--@menu-->, <!--@footer-->, <!--@dock-->, <!--@contact--> e <!--@brief--> (o pedido rápido, dentro do contacto)
//    vêm de site-parts.js, conforme <html lang> e <html data-page>.
// 2. Endereços em LIGACOES.json: %SITE_PT%, %SITE_EN%, %LIGACAO_ALVA%, %LIGACAO_FORMA%, %LIGACAO_CENTRAL%,
//    %LIGACAO_ARCOZELO%, %LIGACAO_PRUMO%, %LIGACAO_SALDRAY%, %LIGACAO_FLASHSCAN%, %LIGACAO_FLASHSCAN_LOJA% e %EMAIL%
//    são trocados pelos valores. O ficheiro é lido em cada pedido, por isso uma alteração aparece ao recarregar.
const file = new URL('./LIGACOES.json', import.meta.url);
const read = () => JSON.parse(readFileSync(file, 'utf8'));

function pecas() {
  return {
    name: 'demiocraft-pecas',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const lang = /<html[^>]*\blang="([^"]+)"/.exec(html)?.[1] || 'pt-PT';
        const page = /<html[^>]*\bdata-page="([^"]+)"/.exec(html)?.[1] || 'home';
        if (!parts.PAGES[page]) throw new Error(`data-page desconhecida: ${page}`);
        for (const k of ['head', 'time', 'header', 'menu', 'footer', 'dock', 'contact', 'brief', 'ld']) {
          html = html.replaceAll(`<!--@${k}-->`, () => parts[k](lang, page));
        }
        const l = read();
        const vals = { SITE_PT: l.site_pt, SITE_EN: l.site_en, LIGACAO_ALVA: l.alva, LIGACAO_FORMA: l.forma, LIGACAO_CENTRAL: l.central, LIGACAO_ARCOZELO: l.arcozelo, LIGACAO_PRUMO: l.prumo, LIGACAO_SALDRAY: l.saldray, LIGACAO_FLASHSCAN: l.flashscan, LIGACAO_FLASHSCAN_LOJA: l.flashscan_loja, EMAIL: l.email };
        for (const [k, v] of Object.entries(vals)) {
          if (!v) throw new Error(`LIGACOES.json: falta o valor de ${k}`);
          html = html.replaceAll(`%${k}%`, v.replace(/\/$/, ''));
        }
        return html;
      },
    },
  };
}

const page = (p) => fileURLToPath(new URL(`./${p}`, import.meta.url));
const input = { pt: page('index.html'), en: page('en/index.html') };
for (const [id, path] of Object.entries(parts.PAGES)) {
  if (id === 'home') continue;
  input[`pt-${id}`] = page(`${path.pt}index.html`);
  input[`en-${id}`] = page(`en/${path.en}index.html`);
}

export default defineConfig({
  plugins: [pecas()],
  build: {
    rollupOptions: { input },
  },
});
