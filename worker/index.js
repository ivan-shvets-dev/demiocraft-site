// DemioCraft: serves the built site (dist/) on two domains, one language each.
// - PT_HOST (demiocraft.pt) serves the Portuguese page, dist/index.html.
// - EN_HOST (demiocraft.com) serves the English page, dist/en/index.html, at its root.
// - www.* goes to the bare domain, http to https; any other host goes to EN_HOST (PT_HOST if it ends in .pt).
// - Each page has a slug per language (PAGES). A slug from the other language redirects to this
//   language's slug on the same domain; a page path without the final slash gets it.
// - robots.txt and sitemap.xml are written per domain.
// - The CSP hashes are the inline scripts (sha256, base64). If one changes, recompute it or the browser
//   will block it:
//   1. «reduce motion» (every page);
//   2. day or night, time() in site-parts.js (every page and both 404 pages; added 6 Dec 2026);
//   3. the dark symbol by day on the 404 pages.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'sha256-zwdA71SDd43pLL2nvLnghh5nxerXoMMxl91W+01XPwc=' 'sha256-LGBvsMoXSFidA1Q7k4QAT4pLbTU1tOFLyh28ECABfYI=' 'sha256-Q8083KjolFYks15x1cWiVDhGzX0FnXZjjII0pQbcDEo='",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self'",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

const SECURITY = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Strict-Transport-Security': 'max-age=31536000',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

// One range only ("bytes=a-b", "bytes=a-" or "bytes=-n"); anything else gets the whole file.
async function partial(res, range) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (m[1] === '' && m[2] === '')) return new Response(res.body, res);
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  let start;
  let end;
  if (m[1] === '') {
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  const headers = new Headers(res.headers);
  if (start >= size || start > end) {
    headers.set('Content-Range', `bytes */${size}`);
    headers.delete('Content-Length');
    return new Response(null, { status: 416, headers });
  }
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(buf.slice(start, end + 1), { status: 206, headers });
}

function redirect(url, host, pathname = url.pathname) {
  const to = new URL(url);
  to.protocol = 'https:';
  to.hostname = host;
  to.port = '';
  to.pathname = pathname;
  return Response.redirect(to.toString(), 301);
}

function robots(host) {
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: https://${host}/sitemap.xml\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}

// Page slugs, in the same order in both languages ('' is the home page).
const PAGES = {
  pt: ['', 'apps', 'websites', 'assistentes', 'saldray', 'processo'],
  en: ['', 'apps', 'websites', 'assistants', 'saldray', 'process'],
};
const slugPath = (slug) => (slug ? `/${slug}/` : '/');

function sitemap(host, pt, en) {
  const lang = host === en ? 'en' : 'pt';
  const urls = PAGES.pt.map((_, i) => {
    const ptUrl = `https://${pt}${slugPath(PAGES.pt[i])}`;
    const enUrl = `https://${en}${slugPath(PAGES.en[i])}`;
    return `  <url>
    <loc>${lang === 'en' ? enUrl : ptUrl}</loc>
    <xhtml:link rel="alternate" hreflang="pt-PT" href="${ptUrl}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${enUrl}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${enUrl}"/>
  </url>`;
  }).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const PT = env.PT_HOST;
    const EN = env.EN_HOST;
    const host = url.hostname;

    // Canonical host and https.
    let target = null;
    if (host === `www.${PT}`) target = PT;
    else if (host === `www.${EN}`) target = EN;
    else if (host !== PT && host !== EN) target = host.endsWith('.pt') ? PT : EN;
    else if (url.protocol !== 'https:') target = host;
    if (target) return redirect(url, target);

    const en = host === EN;
    const p = url.pathname;

    // The English page lives in /en/ but is served at the root of the .com.
    if (p === '/en' || p.startsWith('/en/')) {
      const rest = p.slice(3) || '/';
      return redirect(url, EN, rest);
    }
    if (p === '/robots.txt') return robots(host);
    if (p === '/sitemap.xml') return sitemap(host, PT, EN);

    // Pages: /slug or /slug/ in either language.
    let assetPath = p;
    const page = /^\/([a-z0-9-]+)\/?$/.exec(p);
    if (page) {
      const mine = PAGES[en ? 'en' : 'pt'];
      const other = PAGES[en ? 'pt' : 'en'];
      const slug = page[1];
      if (mine.includes(slug)) {
        if (!p.endsWith('/')) return redirect(url, host, `/${slug}/`);
      } else if (other.includes(slug)) {
        return redirect(url, host, slugPath(mine[other.indexOf(slug)]));
      }
    }
    if (en && (p === '/' || (page && PAGES.en.includes(page[1])))) assetPath = `/en${p}`;

    let assetReq = request;
    if (assetPath !== p) {
      const u = new URL(url);
      u.pathname = assetPath;
      assetReq = new Request(u, request);
    }
    let res = await env.ASSETS.fetch(assetReq);
    if (en && res.status === 404 && assetPath === p) {
      // Unknown path on the .com: let the asset server answer with en/404.html.
      const u = new URL(url);
      u.pathname = `/en${p}`;
      res = await env.ASSETS.fetch(new Request(u, request));
    }

    const media = /^\/media\//.test(p);
    // The asset server ignores Range and always answers 200. Safari will not play an mp4
    // without 206 partial responses, so media ranges are cut here.
    const range = request.headers.get('Range');
    const out = media && range && res.status === 200 && request.method === 'GET'
      ? await partial(res, range)
      : new Response(res.body, res);
    if (media) out.headers.set('Accept-Ranges', 'bytes');
    for (const [k, v] of Object.entries(SECURITY)) out.headers.set(k, v);
    if (p.startsWith('/assets/')) out.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    else if (/^\/(media|fonts|brand)\//.test(p)) out.headers.set('Cache-Control', 'public, max-age=604800');
    if (out.headers.get('Content-Type')?.startsWith('text/html')) {
      // Pages change with each publish: the browser checks again every time (the asset ETag keeps it cheap).
      out.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
      out.headers.set('Vary', 'Host');
    }
    return out;
  },
};
