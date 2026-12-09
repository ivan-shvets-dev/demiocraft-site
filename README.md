# DemioCraft website

This is the website of DemioCraft, my studio for iPhone apps, websites and AI assistants. It is live in Portuguese at [demiocraft.pt](https://demiocraft.pt) and in English at [demiocraft.com](https://demiocraft.com).

## Stack
- **Build:** Vite 6 and plain JavaScript, with no framework. The shared header, menu, footer and contact block are written once in `site-parts.js` and placed into every page at build time.
- **3D:** Three.js. `src/phone-model.js` builds the iPhone in code, with a titanium band, glass, Dynamic Island and camera, and the app screens play on it.
- **Themes:** day and night, a motion pause, and support for `prefers-reduced-motion`.
- **Hosting:** a Cloudflare Worker (`worker/index.js`) serves the static files.
  - It picks the language from the host.
  - It sets a strict Content Security Policy, with hashes for inline scripts, and HSTS.

## Layout
| Path | Contents |
|---|---|
| `index.html`, `apps/`, `websites/`, `assistentes/`, `processo/`, `saldray/` | Portuguese pages |
| `en/` | English pages |
| `src/` | Styles, the 3D scenes and the page scripts |
| `public/` | Images, icons and brand files |
| `LIGACOES.json` | Every external link and the contact email; `vite.config.js` puts them into the pages |
| `worker/`, `wrangler.jsonc` | The Cloudflare Worker |

## Run it
```sh
npm install
npm run dev      # http://127.0.0.1:4310
npm run build    # writes dist/
```

## Not in this repository
- The product films (`.mp4`). The pages show their poster images instead.
- The Sora font file (SIL Open Font License). Add it as `public/fonts/Sora.woff2` to match the live site.
- The real contact email (`LIGACOES.json` holds a placeholder) and the Cloudflare account settings.

---
© 2026 Ivan Shvets (DemioCraft). All rights reserved. See [LICENSE](LICENSE).
