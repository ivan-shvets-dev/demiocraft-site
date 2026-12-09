// Peças comuns a todas as páginas (cabeçalho, menu, rodapé, dock, contacto e parte do <head>).
// O plugin em vite.config.js troca <!--@header-->, <!--@menu-->, <!--@footer-->, <!--@dock-->, <!--@contact-->
// e <!--@head--> por estas peças, conforme a língua (<html lang>) e a página (<html data-page>).
//
// As ligações entre páginas são relativas: funcionam em /en/apps/ (pré-visualização) e em /apps/ (demiocraft.com).

export const PAGES = {
  home: { pt: '', en: '' },
  apps: { pt: 'apps/', en: 'apps/' },
  websites: { pt: 'websites/', en: 'websites/' },
  assistentes: { pt: 'assistentes/', en: 'assistants/' },
  saldray: { pt: 'saldray/', en: 'saldray/' },
  processo: { pt: 'processo/', en: 'process/' },
};
export const NAV = ['apps', 'websites', 'assistentes', 'saldray', 'processo'];

const L = {
  pt: {
    names: { home: 'Início', apps: 'Apps', websites: 'Websites', assistentes: 'Assistentes', saldray: 'Saldray', processo: 'Processo' },
    home: 'DemioCraft, início', main: 'Principal', lang: 'Língua', other: 'English', otherCode: 'EN', otherLang: 'en', otherHref: 'SITE_EN',
    contact: 'Contacto', menu: 'Menu', pages: 'Páginas', copyright: '© 2026 DemioCraft · Estúdio em Portugal',
    cookies: 'Este site não usa cookies nem análises de terceiros.', otherVersion: 'English version',
    dock: 'Movimento', pause: 'Pausar movimento', locale: 'pt_PT', localeAlt: 'en_GB', og: '/og.jpg',
    ogAlt: 'O símbolo da DemioCraft em aço e esmalte vermelho, com o título «Damos forma a apps, websites e assistentes de IA».',
    contactLabel: 'Contacto', contactH: '<span class="w-b">Tem uma ideia?</span> <span class="w-l">Vamos dar&#8209;lhe forma.</span>',
    copy: 'Copiar', contactLead: 'Diga-nos o que faz e o que precisa. Respondemos em português.',
    mode: 'Dia ou noite',
    briefTitle: 'Pedido rápido', briefNeed: 'O que precisa?', briefWhen: 'Para quando?',
    briefNeeds: ['App para iPhone', 'Website', 'Assistente de IA', 'Ainda não sei'],
    briefWhens: ['Este mês', 'Próximos 3 meses', 'Sem pressa'],
    briefSend: 'Escrever o email', briefNote: 'Abre a sua app de email com o pedido já escrito. Não guardamos nada.',
    ldDesc: 'Estúdio em Portugal. Desenhamos e construímos apps para iPhone, websites com 3D e filme, e assistentes de IA para empresas e clínicas.',
  },
  en: {
    names: { home: 'Home', apps: 'Apps', websites: 'Websites', assistentes: 'Assistants', saldray: 'Saldray', processo: 'Process' },
    home: 'DemioCraft, home', main: 'Main', lang: 'Language', other: 'Português', otherCode: 'PT', otherLang: 'pt-PT', otherHref: 'SITE_PT',
    contact: 'Contact', menu: 'Menu', pages: 'Pages', copyright: '© 2026 DemioCraft · Studio in Portugal',
    cookies: 'This site uses no cookies and no third-party analytics.', otherVersion: 'Versão portuguesa',
    dock: 'Motion', pause: 'Pause motion', locale: 'en_GB', localeAlt: 'pt_PT', og: '/og-en.jpg',
    ogAlt: 'The DemioCraft symbol in steel and red enamel, with the headline “We shape apps, websites and AI assistants”.',
    contactLabel: 'Contact', contactH: '<span class="w-b">Have an idea?</span> <span class="w-l">Let’s shape it.</span>',
    copy: 'Copy', contactLead: 'Tell us what you do and what you need. We reply in English or Portuguese.',
    mode: 'Day or night',
    briefTitle: 'Quick request', briefNeed: 'What do you need?', briefWhen: 'When for?',
    briefNeeds: ['iPhone app', 'Website', 'AI assistant', 'Not sure yet'],
    briefWhens: ['This month', 'Next 3 months', 'No rush'],
    briefSend: 'Write the email', briefNote: 'Opens your email app with the request already written. We store nothing.',
    ldDesc: 'Studio in Portugal. We design and build iPhone apps, websites with 3D and film, and AI assistants for companies and clinics.',
  },
};

export const LOGO = `<svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0.5 -1021.6 7556.2 1041.1"><path fill="currentColor" d="M0.5 -39.8L551.0 -993.2L467.9 -640.1L227.0 -222.8Z"/><path fill="currentColor" d="M591.2 -1021.6L1166.6 -25.0L774.1 -208.1L508.2 -668.5Z"/><path fill="#E0482B" d="M1142.2 -0.3L3.8 -0.3L230.3 -183.4L749.6 -183.4Z"/><path fill="currentColor" d="M1860.4 4V-149H1995.9Q2047.6 -149 2088.6 -164.5Q2129.6 -180 2158.2 -208.6Q2186.9 -237.2 2202.1 -277.4Q2217.4 -317.5 2217.4 -366.8Q2217.4 -418.2 2202.1 -458.2Q2186.9 -498.2 2158.2 -526Q2129.6 -553.8 2088.6 -568.1Q2047.6 -582.5 1995.9 -582.5H1860.4V-735.5H1987.4Q2086.4 -735.5 2160.5 -706.9Q2234.6 -678.2 2284.2 -628.2Q2333.9 -578.2 2358.6 -513.6Q2383.4 -449 2383.4 -377.8V-355.8Q2383.4 -289.5 2358.6 -225.1Q2333.9 -160.8 2284.2 -109.1Q2234.6 -57.5 2160.5 -26.8Q2086.4 4 1987.4 4ZM1716.4 4V-735.5H1880.4V4Z"/><path fill="currentColor" d="M2738.9 19.5Q2668.9 19.5 2615.6 -4.5Q2562.4 -28.5 2526.6 -69.1Q2490.9 -109.8 2472.4 -160.2Q2453.9 -210.8 2453.9 -264V-283.5Q2453.9 -338.5 2472.4 -389.4Q2490.9 -440.2 2526.2 -480.1Q2561.6 -520 2613.7 -543.5Q2665.9 -567 2732.9 -567Q2821.4 -567 2882 -527.6Q2942.6 -488.2 2974.2 -424.4Q3005.9 -360.5 3005.9 -286V-231.8H2521.4V-323.2H2909.6L2856.9 -280.5Q2856.9 -330 2843 -364.8Q2829.1 -399.5 2801.7 -418Q2774.4 -436.5 2732.9 -436.5Q2691.6 -436.5 2662.4 -417.6Q2633.1 -398.8 2618 -362.4Q2602.9 -326 2602.9 -273Q2602.9 -224.2 2617.2 -187.8Q2631.6 -151.2 2661.6 -131.1Q2691.6 -111 2738.9 -111Q2783.1 -111 2811.4 -127.8Q2839.6 -144.5 2849.1 -170.2H2996.1Q2984.4 -114.5 2949.5 -71.5Q2914.6 -28.5 2861.2 -4.5Q2807.9 19.5 2738.9 19.5Z"/><path fill="currentColor" d="M3111.9 0V-547.5H3238.9V-311.8H3229.9Q3229.9 -395.8 3251.1 -451.8Q3272.4 -507.8 3314.1 -536.4Q3355.9 -565 3417.4 -565H3424.4Q3486.6 -565 3528.1 -536.4Q3569.6 -507.8 3590.7 -451.8Q3611.9 -395.8 3611.9 -311.8H3573.4Q3573.4 -395.8 3594.7 -451.8Q3616.1 -507.8 3658 -536.4Q3699.9 -565 3761.4 -565H3768.4Q3830.6 -565 3873 -536.4Q3915.4 -507.8 3937.4 -451.8Q3959.4 -395.8 3959.4 -311.8V0H3798.9V-320.8Q3798.9 -365.5 3775.5 -393.5Q3752.1 -421.5 3709.4 -421.5Q3666.1 -421.5 3641 -393Q3615.9 -364.5 3615.9 -317.8V0H3455.4V-320.8Q3455.4 -365.5 3432 -393.5Q3408.6 -421.5 3365.9 -421.5Q3322.6 -421.5 3297.5 -393Q3272.4 -364.5 3272.4 -317.8V0Z"/><path fill="currentColor" d="M4120.9 0V-547.5H4281.4V0ZM4047.9 -429.5V-547.5H4281.4V-429.5Z"/><path fill="#E0482B" d="M4189.4 -785.0L4284.3 -614.1L4094.4 -614.1Z"/><path fill="currentColor" d="M4696.6 19.5Q4624.4 19.5 4568.4 -3Q4512.4 -25.5 4473.6 -64.6Q4434.9 -103.8 4414.9 -154.2Q4394.9 -204.8 4394.9 -261V-283.5Q4394.9 -341.2 4415.7 -392.6Q4436.6 -444 4475.9 -483.1Q4515.1 -522.2 4571.1 -544.6Q4627.1 -567 4696.6 -567Q4766.9 -567 4822.5 -544.6Q4878.1 -522.2 4917.4 -483.1Q4956.6 -444 4977.5 -392.6Q4998.4 -341.2 4998.4 -283.5V-261Q4998.4 -204.8 4978.4 -154.2Q4958.4 -103.8 4919.6 -64.6Q4880.9 -25.5 4824.9 -3Q4768.9 19.5 4696.6 19.5ZM4696.6 -116Q4743.1 -116 4774.4 -136.1Q4805.6 -156.2 4821.7 -191.9Q4837.9 -227.5 4837.9 -272.2Q4837.9 -318.8 4821.2 -354.4Q4804.6 -390 4773 -410.8Q4741.4 -431.5 4696.6 -431.5Q4652.1 -431.5 4620.4 -410.8Q4588.6 -390 4572 -354.4Q4555.4 -318.8 4555.4 -272.2Q4555.4 -227.5 4571.5 -191.9Q4587.6 -156.2 4619.2 -136.1Q4650.9 -116 4696.6 -116Z"/><path fill="currentColor" d="M5462.4 17.3Q5364.7 17.3 5295 -17.3Q5225.4 -52 5182 -107.8Q5138.7 -163.7 5118.4 -229.5Q5098 -295.3 5098 -357.3V-376Q5098 -443 5118.9 -509.3Q5139.7 -575.7 5183 -629.8Q5226.4 -684 5294.4 -716.7Q5362.4 -749.3 5455.7 -749.3Q5549.4 -749.3 5618 -716.2Q5686.7 -683 5727.7 -623.3Q5768.7 -563.7 5777.7 -483H5700.4Q5692 -548 5658 -591.7Q5624 -635.3 5571.9 -657.3Q5519.7 -679.3 5455.7 -679.3Q5386.4 -679.3 5333.9 -654.8Q5281.4 -630.3 5246.2 -586.8Q5211 -543.3 5193.2 -486.8Q5175.4 -430.3 5175.4 -366Q5175.4 -305.3 5193 -249Q5210.7 -192.7 5246.5 -148.5Q5282.4 -104.3 5336.2 -78.5Q5390 -52.7 5462.4 -52.7Q5562.4 -52.7 5630.5 -103.3Q5698.7 -154 5714 -249H5791.4Q5780.7 -173.7 5739.7 -113.3Q5698.7 -53 5629 -17.8Q5559.4 17.3 5462.4 17.3Z"/><path fill="currentColor" d="M5928.7 0V-529.3H5988V-308.3H5982Q5982 -424 6033.2 -479.3Q6084.4 -534.7 6193 -534.7H6210.7V-467.3H6179.7Q6093.4 -467.3 6048.4 -422.5Q6003.4 -377.7 6003.4 -291.7V0Z"/><path fill="currentColor" d="M6651.7 0V-158.7H6639V-347.3Q6639 -406.3 6608.2 -437.7Q6577.4 -469 6512 -469Q6482.7 -469 6452.2 -467.8Q6421.7 -466.7 6394.2 -465.3Q6366.7 -464 6345.7 -461.7V-527.7Q6367 -530 6390.4 -531.8Q6413.7 -533.7 6438.2 -534.3Q6462.7 -535 6485.4 -535Q6566 -535 6615.5 -515Q6665 -495 6688 -452.3Q6711 -409.7 6711 -340V0ZM6472.7 14Q6416.4 14 6373.5 -5.8Q6330.7 -25.7 6306.9 -63.7Q6283 -101.7 6283 -155.7Q6283 -209.3 6307.5 -246.3Q6332 -283.3 6378.7 -302.7Q6425.4 -322 6491.4 -322H6646.4V-264.7H6486.7Q6423.7 -264.7 6390 -234.3Q6356.4 -204 6356.4 -155.3Q6356.4 -105.3 6391.4 -75.7Q6426.4 -46 6486.7 -46Q6523.4 -46 6557.4 -59.7Q6591.4 -73.3 6614.2 -105.8Q6637 -138.3 6639 -194.7L6661.7 -164Q6657.7 -105 6633.4 -65.5Q6609 -26 6568.2 -6Q6527.4 14 6472.7 14Z"/><path fill="currentColor" d="M6913.4 0V-570Q6913.4 -653.3 6956.5 -693Q6999.7 -732.7 7085.4 -732.7H7152.7V-669.3H7071.4Q7029.7 -669.3 7007.5 -647Q6985.4 -624.7 6985.4 -584.7V0ZM6836 -467.3V-524.7H7163.4V-467.3Z"/><path fill="currentColor" d="M7472.4 5.7Q7417.7 5.7 7377.5 -10.2Q7337.4 -26 7315.5 -64.3Q7293.7 -102.7 7293.7 -167.7V-696H7365.7V-157Q7365.7 -111.3 7390.7 -86.5Q7415.7 -61.7 7461 -61.7H7556.7V5.7ZM7198 -472V-529.3H7556.7V-472Z"/></svg>`;

// O botão dia/noite mostra o que se vai ver: a lua de dia, o sol à noite (dia.css escolhe qual).
const MODE_ICONS = '<svg class="mode__moon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a.6.6 0 0 0-.8-.7A9.6 9.6 0 1 0 20.9 15.4a.6.6 0 0 0-.7-.8Z"/></svg>'
  + '<svg class="mode__sun" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g></svg>';

const langOf = (lang) => (lang.startsWith('en') ? 'en' : 'pt');
const baseOf = (page) => (page === 'home' ? '' : '../');
const href = (page, from, lang) => (baseOf(from) + PAGES[page][lang]) || './';
const contactId = (lang) => (lang === 'en' ? 'contact' : 'contacto');

// Dados estruturados (schema.org) para os motores de busca: não é código, o browser não o corre
// (por isso não precisa de hash na CSP). Vai em todas as páginas: head() e <!--@ld--> na página inicial.
export function ld(langAttr) {
  const lang = langOf(langAttr);
  const t = L[lang];
  const site = lang === 'en' ? '%SITE_EN%' : '%SITE_PT%';
  return `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Organization', name: 'DemioCraft',
    url: `${site}/`, logo: `${site}/apple-touch-icon.png`, description: t.ldDesc,
    email: '%EMAIL%', areaServed: 'PT', address: { '@type': 'PostalAddress', addressCountry: 'PT' },
    knowsLanguage: ['pt-PT', 'en'],
  })}</script>`;
}

export function head(langAttr, page) {
  const lang = langOf(langAttr);
  const t = L[lang];
  const pt = `%SITE_PT%/${PAGES[page].pt}`;
  const en = `%SITE_EN%/${PAGES[page].en}`;
  const self = lang === 'en' ? en : pt;
  const site = lang === 'en' ? '%SITE_EN%' : '%SITE_PT%';
  // A primeira linha: antes de a folha de estilos chegar, nenhuma imagem ou vídeo pode ser mais largo do que o ecrã
  // (as imagens do trabalho têm width="1280"–"1600"). Num iPad, uma página mais larga durante o carregamento pode
  // abrir reduzida (shrink-to-fit do WebKit); o viewport também tem shrink-to-fit=no. Depois, style.css diz o mesmo.
  return `<style>img,video{max-width:100%}</style>
  <meta property="og:url" content="${self}">
  <meta property="og:image" content="${site}${t.og}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${t.ogAlt}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="canonical" href="${self}">
  <link rel="alternate" hreflang="pt-PT" href="${pt}">
  <link rel="alternate" hreflang="en" href="${en}">
  <link rel="alternate" hreflang="x-default" href="${en}">
  <meta property="og:locale" content="${t.locale}">
  <meta property="og:locale:alternate" content="${t.localeAlt}">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  ${ld(langAttr)}
  <link rel="preload" href="/fonts/Sora.woff2" as="font" type="font/woff2" crossorigin>
  <script>
    // Antes de pintar: respeita «reduzir movimento».
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.dataset.motion = 'reduced';
  </script>
  ${time()}`;
}

// Dia ou noite, pela hora de quem visita (pedido do Ivan, 6 dez 2026): de dia, os capítulos escuros ficam
// cor de pedra (dia.css); à noite, tinta. Corre no <head>, antes de pintar.
// S: nascer e pôr do sol em Portugal (Coimbra), em horas locais, a meio de cada mês.
// O botão do cabeçalho guarda a escolha de quem visita neste browser (localStorage 'demio-tema'):
// window.demioEscolher(dia) guarda-a, ou apaga-a se coincidir com a hora (volta ao automático).
// ?dia ou ?noite no endereço fixa um dos dois neste separador (para rever); ?auto volta à hora.
// window.demioDia() diz se agora é dia; main.js usa-a para mudar com a página aberta.
export function time() {
  return `<script>
    (function (r) {
      var S = [[7.9, 17.6], [7.6, 18.2], [7.0, 18.7], [7.2, 20.2], [6.7, 20.7], [6.4, 21.1], [6.6, 21.1], [7.0, 20.6], [7.4, 19.9], [7.8, 19.2], [7.4, 17.5], [7.8, 17.3]];
      var K = 'demio-tema', q = /[?&](dia|noite|auto)(?=$|[&=])/.exec(location.search);
      function get(st) { try { return st.getItem(K); } catch (e) { return null; } }
      function hora() { var d = new Date(), s = S[d.getMonth()], h = d.getHours() + d.getMinutes() / 60; return h >= s[0] && h < s[1]; }
      try {
        if (q && q[1] === 'auto') { sessionStorage.removeItem(K); localStorage.removeItem(K); }
        else if (q) sessionStorage.setItem(K, q[1]);
      } catch (e) {}
      window.demioDia = function () {
        var f = (q && q[1] !== 'auto' && q[1]) || get(sessionStorage) || get(localStorage);
        return f ? f === 'dia' : hora();
      };
      window.demioEscolher = function (dia) {
        q = null;
        try {
          sessionStorage.removeItem(K);
          if (dia === hora()) localStorage.removeItem(K); else localStorage.setItem(K, dia ? 'dia' : 'noite');
        } catch (e) {}
      };
      var dia = window.demioDia(), m = document.querySelector('meta[name="theme-color"]');
      r.dataset.time = dia ? 'day' : 'night';
      if (m) { m.dataset.night = m.content; if (dia && m.content === '#14110F') m.content = '#E7E2D9'; }
    })(document.documentElement);
  </script>`;
}

export function header(langAttr, page) {
  const lang = langOf(langAttr);
  const t = L[lang];
  const nav = NAV.map((p) => `      <a href="${href(p, page, lang)}"${p === page ? ' aria-current="page"' : ''}>${t.names[p]}</a>`).join('\n');
  const other = `%${t.otherHref}%/${PAGES[page][lang === 'en' ? 'pt' : 'en']}`;
  const logoHref = page === 'home' ? (lang === 'en' ? '#top' : '#topo') : href('home', page, lang);
  const sw = lang === 'en'
    ? `      <a class="lang__alt" href="${other}" hreflang="pt-PT" lang="pt-PT" aria-label="Português" data-lang-switch>PT</a>
      <span class="lang__cur" aria-current="page">EN</span>`
    : `      <span class="lang__cur" aria-current="page">PT</span>
      <a class="lang__alt" href="${other}" hreflang="en" lang="en" aria-label="English" data-lang-switch>EN</a>`;
  return `<header class="top" data-theme="ink">
    <a class="top__logo" href="${logoHref}" aria-label="${t.home}">${LOGO}</a>
    <nav class="top__nav" aria-label="${t.main}">
${nav}
    </nav>
    <button class="mode" type="button" data-mode aria-label="${t.mode}" title="${t.mode}">${MODE_ICONS}</button>
    <div class="lang" role="group" aria-label="${t.lang}">
${sw}
    </div>
    <a class="btn btn--small top__cta" href="#${contactId(lang)}">${t.contact}</a>
    <button class="top__menu" type="button" aria-expanded="false" aria-controls="menu">${t.menu}</button>
  </header>`;
}

export function menu(langAttr, page) {
  const lang = langOf(langAttr);
  const t = L[lang];
  const items = ['home', ...NAV].map((p) =>
    `      <a href="${href(p, page, lang)}"${p === page ? ' aria-current="page"' : ''}>${t.names[p]}</a>`);
  items.push(`      <a href="#${contactId(lang)}">${t.contact}</a>`);
  return `<div class="menu" id="menu" hidden>
    <nav aria-label="${t.menu}">
${items.join('\n')}
    </nav>
  </div>`;
}

export function footer(langAttr, page) {
  const lang = langOf(langAttr);
  const t = L[lang];
  const other = `%${t.otherHref}%/${PAGES[page][lang === 'en' ? 'pt' : 'en']}`;
  const links = ['home', ...NAV].map((p) => `<a href="${href(p, page, lang)}"${p === page ? ' aria-current="page"' : ''}>${t.names[p]}</a>`).join('');
  const logoHref = page === 'home' ? (lang === 'en' ? '#top' : '#topo') : href('home', page, lang);
  return `<footer class="foot theme-ink">
    <div class="wrap foot__row">
      <a class="foot__logo" href="${logoHref}" aria-label="${t.home}">${LOGO}</a>
      <nav class="foot__nav" aria-label="${t.pages}">${links}</nav>
      <p>${t.copyright}</p>
      <p>${t.cookies}</p>
      <p><a class="foot__lang" href="${other}" hreflang="${t.otherLang}" lang="${t.otherLang}" data-lang-switch>${t.otherVersion}</a></p>
    </div>
  </footer>`;
}

export function dock(langAttr) {
  const t = L[langOf(langAttr)];
  return `<div class="dock" role="group" aria-label="${t.dock}">
    <button class="dock__pause" type="button" aria-pressed="false"><span class="dock__icon" aria-hidden="true"></span><span data-pause-label>${t.pause}</span></button>
  </div>`;
}

export function contact(langAttr) {
  const lang = langOf(langAttr);
  const t = L[lang];
  return `<section class="sec theme-ink contact" id="${contactId(lang)}" data-name="${t.contactLabel}">
      <div class="wrap">
        <p class="label"><i></i>${t.contactLabel}</p>
        <h2 class="display h1">${t.contactH}</h2>
        <div class="contact__row">
          <a class="contact__mail" href="mailto:%EMAIL%">%EMAIL%</a>
          <button class="btn btn--line btn--small" type="button" data-copy="%EMAIL%">${t.copy}</button>
        </div>
        <p class="lead">${t.contactLead}</p>
        <!--@brief-->
      </div>
      <img class="contact__mark" src="/brand/DemioCraft-symbol-white.svg" alt="" width="212" height="212" loading="lazy">
    </section>`;
}

// Pedido rápido no contacto: escolhe-se o que precisa e para quando, e o botão abre o email já escrito.
// Sem JavaScript, o botão abre um email em branco para o mesmo endereço. Nada é enviado para o site.
export function brief(langAttr) {
  const t = L[langOf(langAttr)];
  const pick = (type, name, v) => `<label class="pick"><input type="${type}" name="${name}" value="${v}"><span>${v}</span></label>`;
  return `<div class="brief" data-brief role="group" aria-labelledby="brief-title">
          <p class="brief__title" id="brief-title"><i></i>${t.briefTitle}</p>
          <div class="brief__row" role="group" aria-label="${t.briefNeed}">
            <span class="brief__q" aria-hidden="true">${t.briefNeed}</span>
            ${t.briefNeeds.map((v) => pick('checkbox', 'brief-need', v)).join('\n            ')}
          </div>
          <div class="brief__row" role="group" aria-label="${t.briefWhen}">
            <span class="brief__q" aria-hidden="true">${t.briefWhen}</span>
            ${t.briefWhens.map((v) => pick('radio', 'brief-when', v)).join('\n            ')}
          </div>
          <a class="btn btn--light brief__send" href="mailto:%EMAIL%" data-brief-send>${t.briefSend} <span aria-hidden="true">→</span></a>
          <p class="brief__note">${t.briefNote}</p>
        </div>`;
}
