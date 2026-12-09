// As luzes das aberturas e do contacto sem anéis no Safari.
// O WebKit não faz «dither» aos degradês CSS: a luz vermelha desce cerca de 22 níveis em centenas de píxeis
// e, com 8 bits por canal, cada nível vira um anel (e a luz branca de baixo faz arcos). O grão por cima não
// resolve, porque é somado depois de o degradê já estar arredondado.
// Aqui o mesmo fundo (lido do CSS da secção: --glow-at, --glow-size, --glow-a, --wash, --wash-a, --wash-at e
// --ink-bg) é pintado uma vez num <canvas> à resolução do ecrã, com ruído triangular de ±1 nível em cada canal
// antes de arredondar. A cor média é a mesma do CSS, que fica por baixo como reserva: sem JavaScript, antes de
// pintar, durante a troca dia/noite e ao mudar de tamanho.
// Serve a abertura da página inicial (.hero), as das outras páginas (.phero) e o contacto (.contact): todas usam
// o mesmo degradê (style.css e pages.css), só com variáveis diferentes.
// Sem rede: nada se descarrega. O cálculo corre aos bocados (nenhuma tarefa longa), só quando a secção está
// perto do ecrã, e de novo só quando o tamanho, a hora ou o esquema mudam.

const MAX_PX = 9e6; // teto de píxeis do canvas (o mesmo da forja); acima disto a resolução baixa um pouco
const STOPS = [[0, 1], [0.24, 0.72], [0.46, 0.4], [0.68, 0.14], [0.88, 0]]; // as paragens de .hero em style.css
const WASH_END = 0.6; // a luz branca de baixo acaba a 60 % (style.css)
const WASH_SIZE = [0.8, 0.6]; // radial-gradient(80% 60% at var(--wash-at), …); --wash-at vem do CSS (20% 110% por omissão)
const CHUNK = 240_000; // píxeis por bocado (cerca de 4 ms)

let noise = null; // 256×256×3 valores de ruído triangular em (-1, 1), calculados uma vez
function tpdf() {
  if (noise) return noise;
  noise = new Float32Array(256 * 256 * 3);
  for (let i = 0; i < noise.length; i++) noise[i] = Math.random() + Math.random() - 1;
  return noise;
}

let probe = null; // um canvas só para ler cores CSS em qualquer formato (nunca é desenhado)
function rgbOf(css, fallback) {
  probe ||= document.createElement('canvas').getContext('2d');
  probe.fillStyle = '#000';
  probe.fillStyle = (css || '').trim() || fallback;
  const v = probe.fillStyle; // «#rrggbb» para cores opacas
  if (v[0] === '#' && v.length === 7) return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
  const m = v.match(/[\d.]+/g) || [0, 0, 0];
  return m.slice(0, 3).map(Number);
}
const pair = (s, a, b) => {
  const p = (s || '').trim().split(/\s+/).map((x) => parseFloat(x) / 100);
  return [Number.isFinite(p[0]) ? p[0] : a, Number.isFinite(p[1]) ? p[1] : b];
};

function readParams(el) {
  const cs = getComputedStyle(el);
  const at = pair(cs.getPropertyValue('--glow-at'), 0.74, 0.44);
  const size = pair(cs.getPropertyValue('--glow-size'), 0.52, 0.62);
  const a = parseFloat(cs.getPropertyValue('--glow-a')) || 0;
  const wash = rgbOf(`rgb(${cs.getPropertyValue('--wash')})`, '#fff');
  const washA = parseFloat(cs.getPropertyValue('--wash-a')) || 0;
  const washAt = pair(cs.getPropertyValue('--wash-at'), 0.2, 1.1);
  const bg = rgbOf(cs.getPropertyValue('--ink-bg'), '#14110F');
  return { at, size, a, wash, washA, washAt, bg, key: [at, size, a, wash, washA, washAt, bg].join('|') };
}

const glowAlpha = (r) => {
  if (r >= STOPS[STOPS.length - 1][0]) return 0;
  for (let i = 1; i < STOPS.length; i++) {
    const [r1, a1] = STOPS[i];
    if (r <= r1) {
      const [r0, a0] = STOPS[i - 1];
      return a0 + ((a1 - a0) * (r - r0)) / (r1 - r0);
    }
  }
  return 0;
};

// Pinta as linhas [y0, y1) de img (W×H) com os parâmetros p.
function paintRows(img, W, H, p, y0, y1) {
  const d = img.data;
  const n = tpdf();
  const [bgR, bgG, bgB] = p.bg;
  const [wR, wG, wB] = p.wash;
  const red = [224, 72, 43]; // rgba(224, 72, 43, …) em style.css
  const cx = p.at[0] * W, cy = p.at[1] * H, irx = 1 / (p.size[0] * W), iry = 1 / (p.size[1] * H);
  const wx = p.washAt[0] * W, wy = p.washAt[1] * H, iwx = 1 / (WASH_SIZE[0] * W), iwy = 1 / (WASH_SIZE[1] * H);
  const ga = p.a, wa = p.washA;
  // tabela da luz vermelha por distância (r em [0, 0,88], 2048 passos): rápido e suave o bastante
  const LUT = 2048, rEnd = STOPS[STOPS.length - 1][0];
  const lut = new Float32Array(LUT + 1);
  for (let i = 0; i <= LUT; i++) lut[i] = glowAlpha((i / LUT) * rEnd) * ga;
  const kLut = LUT / rEnd;
  for (let y = y0; y < y1; y++) {
    const dy = (y + 0.5 - cy) * iry, dy2 = dy * dy;
    const ey = (y + 0.5 - wy) * iwy, ey2 = ey * ey;
    const nRow = (y & 255) * 256 * 3;
    let o = y * W * 4;
    for (let x = 0; x < W; x++, o += 4) {
      const dx = (x + 0.5 - cx) * irx;
      const r = Math.sqrt(dx * dx + dy2);
      const ex = (x + 0.5 - wx) * iwx;
      const r2 = Math.sqrt(ex * ex + ey2);
      let R = bgR, G = bgG, B = bgB;
      if (r2 < WASH_END) {
        const k = wa * (1 - r2 / WASH_END);
        R += (wR - R) * k; G += (wG - G) * k; B += (wB - B) * k;
      }
      if (r < rEnd) {
        const f = r * kLut, i = f | 0;
        const k = lut[i] + (lut[i + 1] - lut[i]) * (f - i);
        R += (red[0] - R) * k; G += (red[1] - G) * k; B += (red[2] - B) * k;
      }
      const ni = nRow + (x & 255) * 3;
      R = (R + n[ni] + 0.5) | 0; G = (G + n[ni + 1] + 0.5) | 0; B = (B + n[ni + 2] + 0.5) | 0;
      d[o] = R < 0 ? 0 : R > 255 ? 255 : R;
      d[o + 1] = G < 0 ? 0 : G > 255 ? 255 : G;
      d[o + 2] = B < 0 ? 0 : B > 255 ? 255 : B;
      d[o + 3] = 255;
    }
  }
}

const pause = () => new Promise((r) => setTimeout(r, 0));

// el: a secção (.hero, .phero ou .contact). O canvas (.glow-cv) entra como primeiro filho, por baixo de tudo.
export function createGlow(el) {
  const cv = document.createElement('canvas');
  cv.className = 'glow-cv';
  cv.setAttribute('aria-hidden', 'true');
  el.prepend(cv);
  const ctx = cv.getContext('2d', { alpha: false });
  if (!ctx) { cv.remove(); return null; }
  let near = false; // só se pinta quando a secção está a menos de um ecrã de distância
  let job = 0;
  let shown = ''; // o que o canvas mostra agora (parâmetros e tamanho)
  let shownParams = '';
  let holdUntil = 0;
  let timer = 0;

  async function render() {
    if (!near) return;
    const my = ++job;
    const p = readParams(el);
    const cw = el.clientWidth, ch = el.clientHeight;
    if (!cw || !ch) return;
    const dpr = Math.max(1, Math.min(devicePixelRatio || 1, 3, Math.sqrt(MAX_PX / (cw * ch))));
    const W = Math.round(cw * dpr), H = Math.round(ch * dpr);
    const key = `${p.key}|${W}x${H}`;
    if (key === shown && el.classList.contains('has-glow')) return;
    // só o tamanho mudou: o canvas antigo, esticado, ainda serve até o novo estar pronto; de resto, sai já
    if (p.key !== shownParams) el.classList.remove('has-glow');
    const img = new ImageData(W, H);
    const rows = Math.max(1, Math.floor(CHUNK / W));
    for (let y = 0; y < H; y += rows) {
      paintRows(img, W, H, p, y, Math.min(H, y + rows));
      await pause();
      if (my !== job) return; // um pedido mais novo ganha
    }
    const wait = holdUntil - performance.now();
    if (wait > 0) { await new Promise((r) => setTimeout(r, wait)); if (my !== job) return; }
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    ctx.putImageData(img, 0, 0);
    shown = key;
    shownParams = p.key;
    el.classList.add('has-glow');
  }
  const later = (ms = 180) => { clearTimeout(timer); timer = setTimeout(render, ms); };
  // ao mudar de tamanho: se o esquema mudou (lado a lado ↔ empilhado), o canvas antigo sai já; depois, pinta-se de novo
  const resized = () => {
    if (shownParams && readParams(el).key !== shownParams) el.classList.remove('has-glow');
    later();
  };

  new ResizeObserver(resized).observe(el);
  addEventListener('resize', resized); // também muda com o zoom e ao passar para outro ecrã
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || near) return;
    near = true;
    later(0);
  }, { rootMargin: '100% 0px' }).observe(el);

  return {
    // Troca dia/noite: o CSS faz a transição de cor por baixo; o canvas sai já e volta quando ela acaba.
    retheme(waitMs = 0) {
      job++;
      el.classList.remove('has-glow');
      shown = shownParams = '';
      holdUntil = performance.now() + waitMs;
      later(0);
    },
  };
}
