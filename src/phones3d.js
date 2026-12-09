// «Primeiro fazemos as nossas»: os cinco ecrãs reais do Saldray em iPhones 3D.
// Passam à frente, um a um, enquanto se desce a página; também se arrastam com o dedo ou o rato.
// A lista de imagens continua na página (para leitores de ecrã e se o 3D falhar).
// O modelo do telemóvel está em phone-model.js.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshBasicMaterial, PMREMGenerator, DirectionalLight,
  TextureLoader, CanvasTexture, PlaneGeometry, SRGBColorSpace, NeutralToneMapping,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { H, phoneKit, buildPhone } from './phone-model.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (k) => k * k * (3 - 2 * k);

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, 'rgba(20,17,15,.22)');
  r.addColorStop(0.45, 'rgba(20,17,15,.07)');
  r.addColorStop(1, 'rgba(20,17,15,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export function createPhones(stage, { still = false, onFocus, onReady } = {}) {
  const canvas = stage.querySelector('canvas');
  const imgs = [...stage.querySelectorAll('.phones img')];
  if (!canvas || imgs.length === 0) return null;

  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  const mobile = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.6 : 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const key = new DirectionalLight(0xffffff, 1.5);
  key.position.set(2, 4, 5);
  const rim = new DirectionalLight(0xfff1e0, 2.2); // contraluz: desenha as arestas do aro
  rim.position.set(-3, 2, -4);
  scene.add(key, rim);

  const camera = new PerspectiveCamera(24, 1, 0.1, 60);
  const world = new Group();
  scene.add(world);

  // Peças partilhadas pelos cinco telemóveis
  const kit = phoneKit({ finish: 'natural' });
  const loader = new TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  let pending = imgs.length;

  const phones = imgs.map((img, i) => {
    const ph = buildPhone(kit);
    const phone = ph.group;
    phone.userData.ph = ph;
    loader.load(img.currentSrc || img.src, (tex) => {
      tex.colorSpace = SRGBColorSpace;
      tex.anisotropy = maxAniso;
      ph.setTexture(tex);
      pending -= 1;
      if (pending === 0) ready();
    }, undefined, () => { pending -= 1; if (pending === 0) ready(); });
    phone.userData.index = i;
    world.add(phone);
    return phone;
  });

  const shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({
    map: shadowTexture(), transparent: true, depthWrite: false, toneMapped: false,
  }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -H / 2 * 1.02; // sombra de contacto, junto aos telemóveis (era uma faixa cinzenta larga)
  shadow.scale.set(3.4, .55, 1);
  world.add(shadow);

  const N = phones.length;
  const mid = (N - 1) / 2;

  // Câmara: o telemóvel da frente ocupa sempre a mesma parte do palco
  function layout() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const needH = H * 1.2;
    const needW = w < 700 ? 1.75 : 4.6; // no telemóvel, os do lado saem pelas margens
    const tanH = Math.tan((camera.fov * Math.PI) / 360);
    const distH = needH / (2 * tanH);
    const distW = needW / (2 * tanH * camera.aspect);
    camera.position.set(0, 0.05, Math.max(distH, distW));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }

  // Estado: foco (que telemóvel está à frente), arrasto e inclinação
  let isStill = still;
  let focus = mid;       // valor mostrado
  let scrollFocus = mid; // pedido pelo scroll
  let drag = 0;          // pedido pelo arrasto
  let lastIndex = -1;
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  let clock = 0;

  function place() {
    for (const p of phones) {
      const d = p.userData.index - focus;
      const ad = Math.abs(d);
      const near = Math.min(1, ad);
      const s = Math.sign(d);
      p.position.set(
        s * (near * 0.78 + Math.max(0, ad - 1) * 0.5),
        isStill ? 0 : 0.03 * Math.sin(clock * 0.9 + p.userData.index * 1.3),
        -near * 0.75 - Math.max(0, ad - 1) * 0.35,
      );
      p.rotation.set(0, -s * smooth(near) * 0.88, 0);
      p.scale.setScalar(1 + (1 - near) * 0.1);
      p.userData.ph.light(p.rotation.y + world.rotation.y, world.rotation.x);
      p.visible = ad < 3.2;
    }
    world.rotation.x = tilt.y * 0.12;
    world.rotation.y = tilt.x * 0.18;
    const idx = clamp(Math.round(focus), 0, N - 1);
    if (idx !== lastIndex) { lastIndex = idx; onFocus?.(idx); }
  }

  // Scroll: do primeiro ao último ecrã enquanto o palco atravessa o ecrã
  function readScroll() {
    const r = stage.getBoundingClientRect();
    const k = clamp((innerHeight * 0.88 - r.top) / (innerHeight * 0.76 + r.height * 0.5), 0, 1);
    scrollFocus = k * (N - 1);
  }

  // Arrasto horizontal (o scroll vertical continua a funcionar no telemóvel)
  let down = null;
  canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, drag, moved: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    tilt.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    tilt.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (down) {
      const dx = (e.clientX - down.x) / Math.max(160, r.width * 0.22);
      if (Math.abs(e.clientX - down.x) > 4) down.moved = true;
      drag = down.drag - dx;
    }
    kick();
  });
  const release = (e) => {
    if (!down) return;
    const wasClick = !down.moved;
    down = null;
    if (wasClick) {
      // um clique num telemóvel de lado trá-lo para a frente
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1;
      if (Math.abs(x) > 0.25) drag += Math.sign(x);
    }
    // acaba sempre num ecrã inteiro
    const want = clamp(Math.round(scrollFocus + drag), 0, N - 1);
    drag = want - scrollFocus;
    kick();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', () => { tilt.tx = 0; tilt.ty = 0; kick(); });

  let visible = false;
  let raf = 0;
  let last = performance.now();
  let settled = 0;

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!isStill) { clock += dt; readScroll(); }
    const want = clamp(scrollFocus + drag, -0.35, N - 1 + 0.35);
    const before = focus;
    focus += (want - focus) * (isStill ? 0.25 : 0.12);
    tilt.x += (tilt.tx - tilt.x) * 0.08;
    tilt.y += (tilt.ty - tilt.y) * 0.08;
    place();
    renderer.render(scene, camera);
    settled = Math.abs(focus - before) < 0.0005 && Math.abs(tilt.tx - tilt.x) < 0.001 ? settled + 1 : 0;
    // com movimento, continua (o telemóvel respira); parado, só até assentar
    if (visible && (!isStill || settled < 3)) raf = requestAnimationFrame(frame);
  }
  function kick() {
    if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  function ready() {
    layout();
    place();
    renderer.render(scene, camera);
    onReady?.();
    kick();
  }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, { rootMargin: '80px' }).observe(stage);
  new ResizeObserver(() => { layout(); kick(); }).observe(canvas);
  addEventListener('scroll', kick, { passive: true });

  return {
    setStill(v) {
      isStill = v;
      if (v) { scrollFocus = mid; }
      kick();
    },
  };
}
