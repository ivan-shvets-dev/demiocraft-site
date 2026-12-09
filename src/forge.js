// «A Forja»: as três lâminas do símbolo, em aço escovado e esmalte, juntam-se num golpe.
// A geometria vem dos polígonos do logótipo (sem ficheiros de modelos).
// Estúdio próprio com a cor da página (o aço reflete a pedra de dia e a tinta à noite), aço escovado fino ao longo
// de cada lâmina, arestas com fio de luz, a lâmina de baixo em esmalte inteiro (como no logótipo) e uma sombra suave
// na própria página. No golpe: juntas incandescentes, faíscas finas (só à noite) e um brilho que atravessa o aço.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Object3D, Shape, ExtrudeGeometry, ShapeGeometry, Mesh,
  MeshPhysicalMaterial, MeshBasicMaterial, ShadowMaterial, PMREMGenerator, DirectionalLight, PointLight,
  Color, Vector2, Vector3, Sprite, SpriteMaterial, DataTexture, RepeatWrapping,
  LinearMipmapLinearFilter, LinearFilter, RGBAFormat, UnsignedByteType,
  AdditiveBlending, DoubleSide, BackSide, SRGBColorSpace, NeutralToneMapping, VSMShadowMap, PCFShadowMap,
  BufferGeometry, Float32BufferAttribute, Points, LineSegments, ShaderMaterial, PlaneGeometry, BoxGeometry, Raycaster,
} from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const BLADES = [
  { pts: [[11.48, 173.32], [95.67, 27.51], [82.96, 81.51], [46.12, 145.32]], enamel: false, spin: 0.7 },
  { pts: [[101.82, 23.16], [189.82, 175.57], [129.78, 147.57], [89.12, 77.16]], enamel: false, spin: -0.7 },
  { pts: [[186.08, 179.35], [11.98, 179.35], [46.62, 151.35], [126.04, 151.35]], enamel: true, spin: 0.35 },
];
const CX = 100.65, CY = 101.25, S = 1 / 78;
const SYM_W = (189.82 - 11.48) * S;
const SYM_H = (179.35 - 23.16) * S;
const DEPTH = 0.13;
// O escovado: ar = memória do grão fino, low = relevo largo, riscos 1 em cada `every` linhas com fundura d0 + d1·acaso,
// grain = desvio da cor (o grão que se vê mesmo quando o aço reflete uma zona lisa), rough = variação da rugosidade
const BRUSH = { ar: 0, low: 0.2, every: 96, d0: 0.5, d1: 0.75, grain: 0.14, rough: 0.12, perPx: 1.25 };
const BEVEL = { thickness: 0.022, size: 0.016, segments: 5 };

// A luz que segue o rato (força, alcance, plano z por onde anda) e quanto o símbolo roda para o lado do rato.
// Fraca e curta: com 4 e alcance 4,5 (e o símbolo a rodar mais), o aço debaixo do rato ficava uma folha creme sem grão.
const TORCH = { power: 0.5, range: 2.5, z: 1.2, yaw: 0.2, pitch: 0.15 };

// O clarão do golpe no aço: a luz quente do impacto e o brilho que atravessa as lâminas
// (mais fortes, o aço ficava creme liso, sem escovado, durante quase um segundo)
const FLASH = { heat: 4, glint: 4 };
// Quanto a anisotropia sai do sentido das linhas do escovado (radianos, ~10°, em espelho nas duas lâminas)
const ANISO = 0.17;

// Linha do tempo (segundos)
const OFF0 = 1.25;   // distância inicial das lâminas
const T_IN = 1.05;   // aproximam-se
const T_HOLD = 1.2;  // suspensas
const T_HIT = 1.36;  // o golpe
const T_END = T_HIT + 4.2;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOutExpo = (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
const easeInQuart = (k) => k * k * k * k;
const smooth = (a, b, v) => { const k = clamp01((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// Cor do metal a arrefecer: branco quente → laranja → vermelho da marca → brasa
const HEAT = [
  [1.0, new Color('#FFF4DE')],
  [0.78, new Color('#FFC27A')],
  [0.55, new Color('#FF7A2E')],
  [0.32, new Color('#E0482B')],
  [0.0, new Color('#5A1A10')],
];
const heatColor = (h, out) => {
  for (let i = 0; i < HEAT.length - 1; i++) {
    const [h0, c0] = HEAT[i];
    const [h1, c1] = HEAT[i + 1];
    if (h <= h0 && h >= h1) return out.copy(c1).lerp(c0, (h - h1) / (h0 - h1));
  }
  return out.copy(HEAT[HEAT.length - 1][1]);
};

// O aspeto por hora (<html data-time>): o estúdio reflete a cor da página, pedra de dia e tinta à noite.
// De dia não há faíscas, brasas nem brilho: luz somada não se vê na pedra clara, e pintada parecia sujidade.
// envI: intensidade do estúdio no aço, lado a lado / empilhado. rim: contraluz (quente à noite, neutra e fraca de dia:
// quente, deixava um fio cor de cobre na aresta de dentro da lâmina da esquerda). key: a luz principal; mais forte
// (0,6), com o rato em cima à direita o brilho dela cobria a lâmina da esquerda de creme liso, sem grão.
const LOOK = {
  night: {
    day: false, page: '#14110F', steel: 0xd8d3cb, shadow: 0x000000, shadowOpacity: 0.38, sparks: true, glow: 0.9, core: 1, enamelEnv: 2.3,
    envI: [0.7, 0.95], rim: [0xff9a70, 0.9], key: 0.4,
    env: { room: 1.8, front: 1.5, top: 10, left: 7, rim: 6, red: 1.0 },
    // um painel atrás do símbolo, que só as paredes e os chanfros veem: sem ele, à noite, a parede de fora
    // da lâmina da esquerda era uma faixa castanho-escura, sem fio de luz
    cards: [[9, 4, [0, 1.0, -6.5], '#FFF1E2', 1.5]],
  },
  day: {
    day: true, page: '#E7E2D9', steel: 0xcdccc8, shadow: 0x3a2618, shadowOpacity: 0.15, sparks: false, glow: 0, core: 0.6, enamelEnv: 1.4,
    envI: [0.8, 0.9], rim: [0xfff4ea, 0.35], key: 0.45,
    env: { room: 0.9, front: 1.2, top: 5, left: 3.5, rim: 2.5, red: 1.0 },
    // de dia, duas bandeiras escuras dão ao aço o contraste que a pedra clara não dá; atrás, o painel das paredes
    cards: [[2.6, 9, [-3.2, 0, 5.6], '#1C1815', 1], [1.8, 9, [4.4, 0.6, 5.0], '#1C1815', 1], [9, 4, [0, 1.0, -6.5], '#FFF6EE', 1.2]],
  },
};

// Um estúdio pequeno, sem ficheiros: paredes da cor da página, um painel à frente em degradê, três tiras de luz
// e um cartão vermelho da marca. De dia, duas bandeiras escuras dão ao aço o contraste que a pedra clara não dá.
function studioEnv(renderer, look) {
  const s = new Scene();
  const e = look.env;
  s.add(new Mesh(new BoxGeometry(14, 14, 14), new MeshBasicMaterial({ color: new Color(look.page).multiplyScalar(e.room), side: BackSide })));
  const card = (w, h, pos, color, k) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k), side: DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  // painel grande à frente (atrás de quem vê), em degradê: as faces planas mostram uma passagem de luz, nunca um chapado.
  // O degradê é feito aqui, píxel a píxel (de baixo para cima, como o v da textura): o Safari devolve os degradês
  // de um <canvas> 2D com pontos de cor.
  const gt = gradientTexture([[0, 0x26], [0.58, 0x5e], [1, 0xff]]);
  const front = new Mesh(new PlaneGeometry(9, 5), new MeshBasicMaterial({ map: gt, color: new Color('#FFF6EC').multiplyScalar(e.front), side: DoubleSide }));
  front.position.set(-0.2, 0.5, 6.5);
  front.lookAt(0, 0, 0);
  s.add(front);
  card(8, 0.9, [0.5, 5.6, 2.4], '#FFF3E4', e.top);         // tira de cima (a principal)
  card(0.55, 7, [-5.8, 0.8, 2.8], '#FFFFFF', e.left);      // tira vertical à esquerda
  card(0.45, 7, [5.8, -0.4, -1.2], '#FFD7BF', e.rim);      // contraluz quente à direita
  card(3.2, 2.4, [3.4, -4.6, 3.0], '#E0482B', e.red);      // ressalto vermelho, em baixo
  for (const c of look.cards || []) card(...c);
  const pmrem = new PMREMGenerator(renderer);
  const tex = pmrem.fromScene(s, 0.02).texture;
  pmrem.dispose();
  gt.dispose();
  s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return tex;
}

// Aço escovado: um perfil de sulcos ao longo de v (as linhas correm ao longo de u), fino e de baixo contraste:
// rugosidade 0,24–0,36, um mapa de normais dos mesmos sulcos e um grão de cor (desvio de 14 %) que se vê mesmo quando o aço
// reflete uma zona lisa do estúdio (sem ele, a lâmina ficava uma folha de papel lisa nalguns ângulos).
// 64 de largura chegam (as linhas são constantes em u); a densidade no ecrã acerta-se em layout().
function brushedMaps(renderer, size, width = 64, o = BRUSH) {
  const fine = new Float32Array(size);
  const h = new Float32Array(size);
  let a = 0, b = 0;
  for (let y = 0; y < size; y++) {
    a = a * o.ar + (Math.random() - 0.5);
    b = b * 0.985 + (Math.random() - 0.5) * 0.3;
    fine[y] = a;
    h[y] = a * 0.7 + b * o.low; // pouco relevo largo: com mais, viam-se bandas escuras compridas
  }
  for (let i = 0; i < size / o.every; i++) { // riscos, poucos e rasos (fundos, pareciam madeira)
    const y = (Math.random() * size) | 0;
    const d = o.d0 + Math.random() * o.d1;
    h[y] -= d; fine[y] -= d;
  }
  const norm = (arr) => {
    let mn = Infinity, mx = -Infinity;
    for (const v of arr) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
    const span = mx - mn || 1;
    return [mn, span];
  };
  const [mn, span] = norm(h);
  let fm = 0, fs = 0;
  for (const v of fine) fm += v / size;
  for (const v of fine) fs += (v - fm) ** 2 / size;
  fs = Math.sqrt(fs) || 1;
  const rough = new Uint8Array(width * size * 4);
  const nrm = new Uint8Array(width * size * 4);
  const grain = new Uint8Array(width * size * 4);
  const n = new Vector3();
  for (let y = 0; y < size; y++) {
    const v = (h[y] - mn) / span;
    const g = Math.min(1, Math.max(0.7, 0.9 + o.grain * ((fine[y] - fm) / fs)));
    const dy = (h[(y + 1) % size] - h[(y - 1 + size) % size]) / span;
    n.set(0, -dy * 1.6, 1).normalize();
    for (let x = 0; x < width; x++) {
      const j = (y * width + x) * 4;
      const r = 0.3 + (v - 0.5) * o.rough + (Math.random() - 0.5) * 0.03;
      rough[j] = rough[j + 1] = rough[j + 2] = Math.round(clamp01(r) * 255);
      nrm[j] = Math.round((n.x * 0.5 + 0.5) * 255);
      nrm[j + 1] = Math.round((n.y * 0.5 + 0.5) * 255);
      nrm[j + 2] = Math.round((n.z * 0.5 + 0.5) * 255);
      grain[j] = grain[j + 1] = grain[j + 2] = Math.round(g * 255);
      rough[j + 3] = nrm[j + 3] = grain[j + 3] = 255;
    }
  }
  const mk = (data) => {
    const t = new DataTexture(data, width, size, RGBAFormat, UnsignedByteType);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.generateMipmaps = true;
    t.minFilter = LinearMipmapLinearFilter;
    t.magFilter = LinearFilter;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    t.needsUpdate = true;
    return t;
  };
  return { rough: mk(rough), normal: mk(nrm), grain: mk(grain), size, width };
}

// Texturas feitas píxel a píxel, sem <canvas> 2D: o Safari 27 devolve os degradês de um canvas com pontos de cor
// (verdes, roxos, escuros) que, ampliados no brilho do golpe, se viam como areia colorida no vazio do meio.
const dataTexture = (data, w, h, mip) => {
  const t = new DataTexture(data, w, h, RGBAFormat, UnsignedByteType);
  t.magFilter = LinearFilter;
  t.minFilter = mip ? LinearMipmapLinearFilter : LinearFilter;
  t.generateMipmaps = mip;
  t.needsUpdate = true;
  return t;
};

// Degradê vertical em cinzentos sRGB (paragens [v, valor 0–255], v de baixo para cima), com meio nível de ruído contra degraus
function gradientTexture(stops, h = 256) {
  const d = new Uint8Array(h * 4);
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    let i = 0;
    while (i < stops.length - 2 && v > stops[i + 1][0]) i++;
    const [v0, c0] = stops[i];
    const [v1, c1] = stops[i + 1];
    const c = c0 + (c1 - c0) * clamp01((v - v0) / (v1 - v0));
    d[y * 4] = d[y * 4 + 1] = d[y * 4 + 2] = Math.max(0, Math.min(255, Math.round(c + Math.random() - 0.5)));
    d[y * 4 + 3] = 255;
  }
  const t = dataTexture(d, 1, h, false);
  t.colorSpace = SRGBColorSpace;
  return t;
}

// O brilho por trás do golpe: branco, com a transparência a cair do centro para a borda, (1 − r)^2,78
// (passa pelas paragens do degradê antigo: 1 · 0,45 a 1/4 · 0,08 a 0,6 · 0 na borda), suave e sem anéis.
function glowTexture(n = 256) {
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const r = Math.min(1, Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2));
      const j = (y * n + x) * 4;
      d[j] = d[j + 1] = d[j + 2] = 255;
      d[j + 3] = r >= 1 ? 0 : Math.max(0, Math.min(255, Math.round(Math.pow(1 - r, 2.78) * 255 + Math.random() - 0.5)));
    }
  }
  return dataTexture(d, n, n, true);
}

const toLocal = ([x, y]) => new Vector2((x - CX) * S, -(y - CY) * S);

function extrude(pts, depth, bevel) {
  const geo = new ExtrudeGeometry(new Shape(pts), {
    depth, steps: 1, curveSegments: 1,
    bevelEnabled: true, bevelThickness: bevel.thickness, bevelSize: bevel.size, bevelOffset: -bevel.size, bevelSegments: bevel.segments,
  });
  geo.translate(0, 0, -depth / 2);
  // normais suaves no chanfro e vivas nos cantos: o fio de cada lâmina apanha a luz numa linha contínua.
  // (toCreasedNormals junta vértices a menos de 0,01 unidades e o chanfro tem 0,004 por segmento: escala-se ×100 e volta)
  geo.scale(100, 100, 100);
  const out = toCreasedNormals(geo, Math.PI / 4.5);
  geo.dispose();
  out.scale(0.01, 0.01, 0.01);
  return out;
}

// As três juntas entre as lâminas, onde o golpe solta faíscas (coordenadas do logótipo)
const SEAMS = [
  [[98.7, 24], [86, 79]],
  [[188, 177.5], [128, 149.5]],
  [[11.7, 176.3], [46.4, 148.3]],
];
// O vazio do meio (arestas de dentro das lâminas)
const HOLE = [[86, 79.3], [128, 149.5], [46.4, 148.3]];

// Faíscas: riscos finos (cabeça e cauda, como numa rebarbadora) com uma cabeça viva por cima.
// uLim: limites no ecrã (x mínimo e y máximo, em coordenadas normalizadas) onde as faíscas se apagam,
// para nunca passarem por cima do texto nem da barra de cima.
const SPARK_PATH = /* glsl */`
  uniform float uTime; uniform vec2 uLim;
  attribute vec3 aVel; attribute vec4 aSeed; // vida, atraso, atraso da cauda (0 = cabeça), brilho
  varying float vA;
  vec3 at(float t) {
    float k = 3.2;
    float e = (1.0 - exp(-k * t)) / k;
    return position + aVel * e + vec3(0.0, -3.0, 0.0) / k * (t - e);
  }
  float wall(vec4 c) {
    vec2 q = c.xy / c.w;
    return smoothstep(uLim.x, uLim.x + 0.12, q.x) * (1.0 - smoothstep(uLim.y - 0.12, uLim.y, q.y));
  }`;
const SPARK_VERT = /* glsl */`
  ${SPARK_PATH}
  void main() {
    float t = uTime - aSeed.y;
    float alive = step(0.0, t) * step(t, aSeed.x);
    // uma faísca morta sai do ecrã (com tamanho 0 o GL ainda desenhava 1 px: pontos parados nas juntas)
    if (alive < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vA = 0.0; return; }
    float age = clamp(t / aSeed.x, 0.0, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at(max(t - aSeed.z, 0.0)), 1.0);
    vA = (1.0 - age * age) * (1.0 - step(0.001, aSeed.z)) * aSeed.w * wall(gl_Position);
  }`;
const SPARK_FRAG = /* glsl */`
  varying float vA;
  void main() {
    vec3 col = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.92, 0.78), vA);
    gl_FragColor = vec4(col * vA, vA);
  }`;
const HEAD_VERT = /* glsl */`
  ${SPARK_PATH}
  uniform float uPx;
  void main() {
    float t = uTime - aSeed.y;
    float alive = step(0.0, t) * step(t, aSeed.x);
    if (alive < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vA = 0.0; return; }
    float age = clamp(t / aSeed.x, 0.0, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at(t), 1.0);
    vA = (1.0 - age * age) * aSeed.w * wall(gl_Position);
    gl_PointSize = uPx * (1.0 - 0.35 * age);
  }`;
const HEAD_FRAG = /* glsl */`
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = (1.0 - smoothstep(0.55, 1.0, d)) * vA; // núcleo duro, borda curta
    vec3 col = mix(vec3(1.0, 0.5, 0.18), vec3(1.0, 0.96, 0.88), vA);
    gl_FragColor = vec4(col * a, a);
  }`;

// Brasas: sobem devagar enquanto a página está aberta (só à noite)
const EMBER_VERT = /* glsl */`
  uniform float uClock; uniform float uProj; uniform float uScale;
  attribute vec3 aSeed; // fase, vida, tamanho
  varying float vK;
  void main() {
    float t = mod(uClock + aSeed.x * aSeed.y, aSeed.y);
    vK = t / aSeed.y;
    vec3 p = position;
    p.y += t * 0.2;
    p.x += sin(t * 1.3 + aSeed.x * 6.28) * 0.05;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSeed.z * uScale * uProj / -mv.z, 1.5, 5.5);
  }`;
const EMBER_FRAG = /* glsl */`
  uniform float uAmount;
  varying float vK;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.5, 0.15, d);
    float a = core * sin(vK * 3.14159) * uAmount;
    gl_FragColor = vec4(vec3(1.0, 0.62, 0.3) * a, a);
  }`;

// Juntas incandescentes: o calor concentra-se onde as lâminas se tocam e no vazio do meio, e desvanece para dentro
const CORE_VERT = /* glsl */`
  varying vec2 vP;
  void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const CORE_FRAG = /* glsl */`
  uniform vec3 uColor; uniform float uHeat; uniform float uClosed; uniform vec2 uSeg[12];
  varying vec2 vP;
  float sd(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
  void main() {
    float d = 10.0;
    for (int i = 0; i < 6; i++) d = min(d, sd(vP, uSeg[i * 2], uSeg[i * 2 + 1]));
    float a = clamp(uHeat * 2.2, 0.0, 1.0) * exp(-d * 10.0) * uClosed;
    gl_FragColor = vec4(uColor * a, a);
  }`;

function makeSparks(count) {
  const pos = [], vel = [], seed = [];
  const hPos = [], hVel = [], hSeed = [];
  for (let i = 0; i < count; i++) {
    const [a, b] = SEAMS[i % SEAMS.length];
    const k = Math.random();
    const p = toLocal([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    const out = new Vector3(p.x, p.y + 0.15, 0).normalize();
    const speed = 1.2 + Math.random() ** 2 * 3.2;
    const v = new Vector3(out.x + (Math.random() - 0.5) * 1.1, out.y + (Math.random() - 0.2) * 1.1, 0.3 + Math.random() * 0.8)
      .normalize().multiplyScalar(speed);
    const life = 0.35 + Math.random() * 0.75;
    const delay = Math.random() * 0.06;
    const lag = 0.045 + Math.random() * 0.025;
    const bright = 0.6 + Math.random() * 0.4;
    for (const tail of [0, lag]) {
      pos.push(p.x, p.y, 0.05);
      vel.push(v.x, v.y, v.z);
      seed.push(life, delay, tail, bright);
    }
    hPos.push(p.x, p.y, 0.05);
    hVel.push(v.x, v.y, v.z);
    hSeed.push(life, delay, 0, bright);
  }
  const geo = (p, v, s) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(p, 3));
    g.setAttribute('aVel', new Float32BufferAttribute(v, 3));
    g.setAttribute('aSeed', new Float32BufferAttribute(s, 4));
    return g;
  };
  const uniforms = { uTime: { value: -1 }, uLim: { value: new Vector2(-2, 2) }, uPx: { value: 3 } };
  const opts = { uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending, premultipliedAlpha: true };
  const lines = new LineSegments(geo(pos, vel, seed), new ShaderMaterial({ ...opts, vertexShader: SPARK_VERT, fragmentShader: SPARK_FRAG }));
  const heads = new Points(geo(hPos, hVel, hSeed), new ShaderMaterial({ ...opts, vertexShader: HEAD_VERT, fragmentShader: HEAD_FRAG }));
  lines.frustumCulled = heads.frustumCulled = false;
  const group = new Group();
  group.add(lines, heads);
  group.userData.uniforms = uniforms;
  return group;
}

function makeEmbers(count) {
  const pos = [], seed = [];
  for (let i = 0; i < count; i++) {
    const [a, b] = SEAMS[(i % 2) + 1]; // as juntas de baixo, de onde o calor sobe
    const k = Math.random();
    const p = toLocal([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    pos.push(p.x + (Math.random() - 0.5) * 0.5, p.y + Math.random() * 0.3, (Math.random() - 0.3) * 0.6);
    seed.push(Math.random(), 3 + Math.random() * 4, 0.008 + Math.random() * 0.014);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new Float32BufferAttribute(seed, 3));
  const mat = new ShaderMaterial({
    uniforms: { uClock: { value: 0 }, uProj: { value: 1 }, uScale: { value: 1 }, uAmount: { value: 0 } },
    vertexShader: EMBER_VERT, fragmentShader: EMBER_FRAG,
    transparent: true, depthWrite: false, blending: AdditiveBlending, premultipliedAlpha: true,
  });
  const pts = new Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

// API: createForge(canvas, { still, onReady }) devolve { setDay(bool), setStill(bool) } ou null sem WebGL.
// Outras opções (as antigas onTemp e onStrike) são ignoradas.
export function createForge(canvas, { still = false, onReady } = {}) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return null;
  }
  const touch = matchMedia('(pointer: coarse)').matches;
  const vsm = renderer.capabilities.isWebGL2
    && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = vsm ? VSMShadowMap : PCFShadowMap;

  const scene = new Scene();
  const envs = new Map();
  const envFor = (l) => { if (!envs.has(l)) envs.set(l, studioEnv(renderer, l)); return envs.get(l); };

  const camera = new PerspectiveCamera(28, 1, 0.1, 60);
  camera.position.set(0, 0, 8);

  const rig = new Group();   // posição e escala no ecrã
  const sym = new Group();   // inclinação e respiração
  rig.add(sym);
  scene.add(rig);

  // Luz principal de cima e da esquerda: a sombra cai para baixo e para a direita, longe do texto
  const key = new DirectionalLight(0xfff1e2, 0);
  key.position.set(-2.4, 3.4, 5.2);
  const keyTarget = new Object3D();
  rig.add(keyTarget);
  key.target = keyTarget;
  key.castShadow = true;
  key.shadow.mapSize.set(touch ? 512 : 1024, touch ? 512 : 1024);
  key.shadow.radius = vsm ? 14 : 4;
  key.shadow.blurSamples = 16;
  key.shadow.bias = vsm ? -0.0006 : -0.0015;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 16;
  const rim = new DirectionalLight(0xffffff, 0);
  rim.position.set(3.5, -1.0, -3.0);
  scene.add(key, rim);

  let look = document.documentElement.dataset.time === 'day' ? LOOK.day : LOOK.night;

  // Uma matéria por lâmina de aço: as linhas do escovado correm ao longo da aresta comprida de cada uma.
  // Só as faces são escovadas (grupo 0 da extrusão); o chanfro e as paredes (grupo 1) são aço polido liso, com a mesma cor:
  // o escovado posto nas paredes, com as coordenadas que a extrusão lhes dá, parecia uma aresta lascada.
  const maps = brushedMaps(renderer, touch ? 512 : 1024);
  const steels = [];
  const steelMaps = [];
  const steelFor = (angle) => {
    const rough = maps.rough.clone();
    const normal = maps.normal.clone();
    const grain = maps.grain.clone();
    for (const t of [rough, normal, grain]) { t.rotation = angle; steelMaps.push(t); }
    const face = new MeshPhysicalMaterial({
      color: look.steel, map: grain, metalness: 1, roughness: 1, roughnessMap: rough,
      normalMap: normal, normalScale: new Vector2(0.33, 0.33),
      // o referencial da anisotropia segue as coordenadas do mapa de normais (já rodadas com a lâmina): 0 = ao longo
      // das linhas. Aqui, quase ao longo delas, 10° em espelho nas duas lâminas: as duas leem-se o mesmo aço.
      // (Com angle + π/2 a da direita, de frente, refletia a parte escura do estúdio e ficava castanho-escura ao lado da
      // da esquerda, creme; a 0° o brilho do golpe espalhava-se pela face toda, sem escovado.)
      anisotropy: 0.8, anisotropyRotation: -Math.sign(angle) * ANISO,
      clearcoat: 0.2, clearcoatRoughness: 0.08,
      emissive: new Color('#FF7A3D'), emissiveIntensity: 0,
    });
    const edge = new MeshPhysicalMaterial({
      color: look.steel, metalness: 1, roughness: 0.2,
      clearcoat: 0.3, clearcoatRoughness: 0.08,
      emissive: new Color('#FF7A3D'), emissiveIntensity: 0,
    });
    steels.push(face, edge);
    return [face, edge];
  };
  // A lâmina de baixo é esmalte inteiro, como no logótipo, com verniz e um brilho de cetim. A base é um pouco mais clara
  // do que #E0482B porque o mapeamento de tons (Neutral) escurece os canais fracos: no ecrã dá o vermelho da marca.
  const enamel = new MeshPhysicalMaterial({
    color: 0xe35a45, metalness: 0, roughness: 0.45,
    clearcoat: 1, clearcoatRoughness: 0.06,
    sheen: 0.6, sheenColor: new Color('#FF7A5C'), sheenRoughness: 0.4,
    emissive: new Color('#FF5A2A'), emissiveIntensity: 0,
  });

  const blades = BLADES.map((b) => {
    const pts = b.pts.map(toLocal);
    const e = pts[1].clone().sub(pts[0]);
    const mesh = new Mesh(extrude(pts, DEPTH, BEVEL), b.enamel ? enamel : steelFor(Math.atan2(e.y, e.x)));
    mesh.castShadow = true;
    const c = b.pts.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]).map((v) => v / b.pts.length);
    mesh.userData.dir = new Vector3((c[0] - CX) * S, -(c[1] - CY) * S, 0).normalize();
    mesh.userData.spin = b.spin;
    sym.add(mesh);
    return mesh;
  });

  // A página: um plano atrás do símbolo que só recebe a sombra (transparente no resto)
  const pageMat = new ShadowMaterial({ color: look.shadow, opacity: look.shadowOpacity, depthWrite: false });
  const page = new Mesh(new PlaneGeometry(16, 12), pageMat);
  page.position.z = -0.6;
  page.receiveShadow = true;
  rig.add(page);

  // Núcleo incandescente atrás das juntas (só aparece com as lâminas juntas)
  const seg = [...SEAMS, [HOLE[0], HOLE[1]], [HOLE[1], HOLE[2]], [HOLE[2], HOLE[0]]].flat().map(toLocal);
  const coreMat = new ShaderMaterial({
    uniforms: { uColor: { value: new Color() }, uHeat: { value: 0 }, uClosed: { value: 0 }, uSeg: { value: seg } },
    vertexShader: CORE_VERT, fragmentShader: CORE_FRAG,
    transparent: true, depthWrite: false, premultipliedAlpha: true,
  });
  const core = new Mesh(new ShapeGeometry(new Shape([[98.7, 24], [189.2, 178.6], [12.2, 178.6]].map(toLocal))), coreMat);
  core.position.z = -0.03;
  sym.add(core);

  const glow = new Sprite(new SpriteMaterial({
    map: glowTexture(), color: 0xff7a3d, transparent: true, opacity: 0,
    blending: AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  glow.scale.set(3.2, 3.2, 1);
  glow.position.set(0, -0.25, -0.7);
  sym.add(glow);

  const heatLight = new PointLight(0xff6a2b, 0, 5, 2);
  heatLight.position.set(0, -0.25, 0.6);
  sym.add(heatLight);

  const sparks = makeSparks(touch ? 140 : 240);
  const sparkU = sparks.userData.uniforms;
  const embers = makeEmbers(touch ? 22 : 40);
  rig.add(sparks, embers);

  // Um brilho que atravessa o aço logo a seguir ao golpe, e a luz que segue o rato
  const finePointer = matchMedia('(pointer: fine)').matches;
  const torch = new PointLight(0xffe8d2, 0, TORCH.range, 2);
  torch.position.set(0, 0, TORCH.z);
  scene.add(torch);
  const torchTarget = new Vector3(0, 0, TORCH.z);
  let torchOn = 0;
  const glint = new PointLight(0xfff2e6, 0, 3.5, 2);
  sym.add(glint);

  // Esquema: lado a lado (computador) ou empilhado (telemóvel e ecrãs ao alto)
  const stackedMQ = matchMedia('(max-aspect-ratio: 6/5), (max-width: 760px)');
  const NAV = 88; // a barra de cima e uma margem, em píxeis CSS: as faíscas apagam-se antes
  function sparkLimits() {
    const h = canvas.clientHeight || 1;
    const top = canvas.getBoundingClientRect().top;
    sparkU.uLim.value.set(
      // lado a lado: nunca para a esquerda do meio (a coluna do texto); empilhado: o texto fica por baixo do quadro
      stackedMQ.matches ? -2 : 0,
      1 - (2 * Math.max(0, NAV - top)) / h,
    );
  }
  function layout() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    // Retina inteira (até 3×), com um teto de píxeis por fotograma: 9 MP com rato, 5,5 MP em ecrãs de toque
    const pr = Math.max(1, Math.min(devicePixelRatio || 1, 3, Math.sqrt((touch ? 5.5e6 : 9e6) / (w * h))));
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const visH = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    const visW = visH * camera.aspect;
    let sc;
    if (stackedMQ.matches) {
      sc = Math.min((visW * 0.6) / SYM_W, (visH * 0.6) / SYM_H);
      rig.position.set(0, -visH * 0.07, 0);
    } else {
      sc = Math.min((visH * 0.54) / SYM_H, (visW * 0.36) / SYM_W);
      rig.position.set(visW * 0.23, visH * 0.03, 0);
    }
    rig.scale.setScalar(sc);
    envIntensity();
    // o escovado com cerca de BRUSH.perPx linhas por píxel do ecrã: fino, sem se desfazer em média nem tremer
    const rv = ((sc * h * pr) / visH) * BRUSH.perPx / maps.size;
    for (const t of steelMaps) t.repeat.set(rv * (maps.size / maps.width), rv);
    const sh = key.shadow.camera;
    sh.left = sh.bottom = -2.6 * sc;
    sh.right = sh.top = 2.6 * sc;
    sh.updateProjectionMatrix();
    // tamanhos em píxeis do ecrã: brasas pela perspetiva, cabeças das faíscas fixas (2,5–4 px)
    const proj = (h * pr) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    embers.material.uniforms.uProj.value = proj;
    embers.material.uniforms.uScale.value = sc;
    sparkU.uPx.value = Math.min(4, Math.max(2.5, 1.5 * pr));
    sparkLimits();
  }

  // Rato: inclinação com mola
  const target = new Vector2();
  const tilt = new Vector2();
  const vel = new Vector2();
  const ray = new Vector3();
  addEventListener('pointermove', (e) => {
    target.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    if (!finePointer || e.pointerType !== 'mouse') return;
    // o ponto do rato, projetado num plano um pouco à frente do símbolo
    const r = canvas.getBoundingClientRect();
    ray.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1, 0.5)
      .unproject(camera).sub(camera.position).normalize();
    const d = (TORCH.z - camera.position.z) / ray.z;
    torchTarget.copy(camera.position).addScaledVector(ray, d);
    torchOn = 1;
    canvas.style.cursor = !isStill && hits(e) ? 'pointer' : '';
    kick();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { torchOn = 0; });

  // Clicar ou tocar no símbolo volta a forjá-lo
  const caster = new Raycaster();
  const ndc = new Vector2();
  function hits(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    caster.setFromCamera(ndc, camera);
    return caster.intersectObjects(blades, false).length > 0;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (isStill || !hits(e) || t < T_HIT + 0.5) return;
    t = 0;
    offStart = 0.9;
    restartAt = clock;
    sparks.scale.x = Math.random() < 0.5 ? -1 : 1;
    sparkLimits();
    kick();
  });

  const heroEl = canvas.closest('.hero') || canvas.parentElement;
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(heroEl);

  let isStill = still;
  let ready = false;
  let t = isStill ? T_END : 0; // tempo da animação (só avança quando há movimento)
  let clock = 0;               // tempo da respiração
  let last = performance.now();
  let raf = 0;
  let restartAt = -10; // quando o símbolo foi forjado de novo
  let offStart = OFF0;  // de quão longe vêm as lâminas (menos ao forjar de novo)
  let offShown = isStill ? 0 : OFF0;
  let heatShown = 0;
  let struck = false;
  let skip = false;
  let lastScroll = -1;
  const tmpColor = new Color();
  const EMBER = new Color(0xff7a3d);

  function pose() {
    // aproximação e golpe
    let off;
    if (t < T_IN) off = lerp(offStart, 0.3, easeOutExpo(t / T_IN));
    else if (t < T_HOLD) off = 0.3;
    else if (t < T_HIT) off = lerp(0.3, 0, easeInQuart((t - T_HOLD) / (T_HIT - T_HOLD)));
    else off = 0;
    // ao forjar de novo, as lâminas afastam-se num instante em vez de saltarem
    offShown += (off - offShown) * (clock - restartAt < 0.6 ? 0.2 : 1);
    off = offShown;
    const spinK = off / OFF0;

    // calor: um brilho fraco antes do golpe, branco no impacto, depois arrefece
    const pre = 0.14 * smooth(0.5, T_HIT, t);
    heatShown = Math.max(t < T_HIT ? pre : Math.exp(-(t - T_HIT) * 1.3), heatShown * 0.96);
    const heat = isStill ? 0 : heatShown;
    const since = t - T_HIT;

    // ao descer a página, as lâminas (e as sombras) separam-se nos três ofícios
    const scrollK = isStill ? 0 : clamp01(window.scrollY / Math.max(1, heroEl.offsetHeight * 0.9));
    const sep = off + scrollK * 0.55;

    for (const m of blades) {
      m.position.copy(m.userData.dir).multiplyScalar(sep);
      m.position.z = off * 0.9;
      m.rotation.set(spinK * 0.5, 0, m.userData.spin * spinK);
    }

    heatColor(heat, tmpColor);
    coreMat.uniforms.uColor.value.copy(tmpColor);
    // de dia as juntas arrefecem mais depressa: na pedra clara, um resto de brilho parecia vidro cor-de-rosa no vazio do meio
    coreMat.uniforms.uHeat.value = heat * look.core * (look.day ? Math.exp(-Math.max(0, since) * 1.6) : 1);
    coreMat.uniforms.uClosed.value = 1 - clamp01(off / 0.3);
    core.visible = heat > 0.004;
    // o clarão do golpe (o brilho por trás e a luz quente sobre o aço) é curto e apaga-se de vez;
    // as juntas guardam o calor mais tempo. (Um resto de luz deixava uma mancha cor de ferrugem no aço,
    // e o brilho por trás enchia o vazio do meio com um triângulo cor de laranja.)
    const flash = isStill || since < 0 ? 0 : Math.exp(-since * 3) * (1 - smooth(1.2, 2.0, since));
    const lightFlash = isStill || since < 0 ? 0 : Math.exp(-since * 5) * (1 - smooth(0.6, 1.2, since));
    glow.material.opacity = flash * look.glow;
    glow.material.color.copy(tmpColor).lerp(EMBER, 0.5);
    glow.visible = look.glow > 0 && flash > 0.004;
    heatLight.intensity = lightFlash * FLASH.heat;
    enamel.emissiveIntensity = heat * 0.3;
    for (const m of steels) m.emissiveIntensity = heat * 0.1;

    // faíscas e brasas: só à noite, e nada disto existe com o movimento parado
    sparks.visible = look.sparks && !isStill && since > 0 && since < 1.3;
    sparkU.uTime.value = since;
    if (since > 2.2) struck = true;
    embers.visible = look.sparks && !isStill;
    embers.material.uniforms.uAmount.value = 0.9 * (struck ? 1 : smooth(0.4, 2.2, since));
    embers.material.uniforms.uClock.value = clock;

    // o brilho do golpe: uma luz passa por cima do aço, de cima à esquerda para baixo à direita
    const gk = clamp01((since - 0.15) / 0.9);
    glint.intensity = isStill || since < 0.15 || gk >= 1 ? 0 : Math.sin(gk * Math.PI) * FLASH.glint;
    glint.position.set(lerp(-1.4, 1.4, gk), lerp(0.9, -0.5, gk), 0.7);

    const punch = since > 0 ? 1 + 0.03 * Math.exp(-since * 7) * Math.cos(since * 20) : 1;
    sym.scale.setScalar(punch);

    // respiração + inclinação; o giro fica curto para o aço nunca refletir só o painel claro (uma folha lisa)
    const idle = isStill ? 0 : 1;
    sym.rotation.x = tilt.y * TORCH.pitch + idle * 0.03 * Math.sin(clock * 0.31) + scrollK * 0.35;
    sym.rotation.y = Math.max(-0.3, Math.min(0.3, tilt.x * TORCH.yaw + idle * 0.06 * Math.sin(clock * 0.23)));
    sym.position.y = idle * 0.03 * Math.sin(clock * 0.6);
    if (since > 0 && since < 0.4 && !isStill) sym.position.x = 0.014 * Math.exp(-since * 10) * Math.sin(since * 95);
    else sym.position.x = 0;
  }

  function frame(now) {
    raf = 0;
    // em ecrãs de toque, depois da abertura e sem deslizar a página, a respiração corre a 30 imagens por segundo
    if (touch && !isStill && t >= T_END && window.scrollY === lastScroll && (skip = !skip)) {
      if (visible) raf = requestAnimationFrame(frame);
      return;
    }
    lastScroll = window.scrollY;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!isStill) {
      t = Math.min(T_END, t + dt);
      clock += dt;
      // mola do rato (por passos de 1/60 s, a mesma a 30 ou a 60 imagens por segundo)
      for (let i = Math.max(1, Math.round(dt * 60)); i > 0; i--) {
        vel.x += (target.x - tilt.x) * 0.045; vel.y += (target.y - tilt.y) * 0.045;
        vel.multiplyScalar(0.82);
        tilt.add(vel);
      }
      torch.position.lerp(torchTarget, 0.14);
      torch.intensity += ((finePointer ? torchOn * TORCH.power : 0) - torch.intensity) * 0.08;
    } else {
      torch.intensity = 0;
    }
    pose();
    renderer.render(scene, camera);
    if (onReady) { const cb = onReady; onReady = null; requestAnimationFrame(() => cb()); }
    if (!isStill && visible) raf = requestAnimationFrame(frame);
  }
  function kick() {
    if (ready && !raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  // de frente (empilhado, símbolo ao centro) o aço vê a parte mais escura do estúdio: um pouco mais de luz refletida
  function envIntensity() { scene.environmentIntensity = look.envI[stackedMQ.matches ? 1 : 0]; }
  function applyLook() {
    envIntensity();
    key.intensity = look.key;
    rim.color.set(look.rim[0]);
    rim.intensity = look.rim[1];
    for (const m of steels) m.color.set(look.steel);
    scene.environment = envFor(look);
    pageMat.color.set(look.shadow);
    pageMat.opacity = look.shadowOpacity;
    // o esmalte leva o estúdio como mapa próprio, para ter a sua intensidade (scene.environmentIntensity sobrepõe-se)
    enamel.envMap = scene.environment;
    enamel.envMapIntensity = look.enamelEnv;
  }
  applyLook();

  layout();
  new ResizeObserver(() => { layout(); kick(); }).observe(canvas);
  stackedMQ.addEventListener('change', () => { layout(); kick(); });
  // Compila já todos os programas (o núcleo e as faíscas só aparecem no golpe: compilados aí, engasgavam-no),
  // depois o primeiro fotograma e só então onReady. O outro estúdio (dia ou noite) prepara-se depois da abertura.
  const settle = (ms) => new Promise((r) => setTimeout(r, ms));
  Promise.race([renderer.compileAsync(scene, camera), settle(2500)]).catch(() => {}).then(() => {
    ready = true;
    // o primeiro fotograma desenha-se sempre (mesmo com a abertura fora do ecrã), para onReady chegar a tempo
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    setTimeout(() => envFor(look === LOOK.day ? LOOK.night : LOOK.day), (T_END + 1) * 1000);
  });

  return {
    setDay(v) {
      look = v ? LOOK.day : LOOK.night;
      applyLook();
      kick();
    },
    setStill(v) {
      isStill = v;
      if (v) { t = T_END; tilt.set(0, 0); vel.set(0, 0); offShown = 0; heatShown = 0; canvas.style.cursor = ''; }
      kick();
    },
  };
}
