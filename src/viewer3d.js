// Página do Saldray: um iPhone 3D que se inclina com o dedo ou o rato. As costas não se mostram
// (6 dez 2026, pedido do Ivan: a traseira não estava ao nível da frente); a rotação fica em ±YAW_MAX.
// e que muda de ecrã quando a página pede (show). Sem 3D, a página mostra as mesmas capturas em imagem.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshBasicMaterial, PMREMGenerator, DirectionalLight,
  TextureLoader, CanvasTexture, PlaneGeometry, SRGBColorSpace, NeutralToneMapping,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { H, phoneKit, buildPhone } from './phone-model.js';

const TAU = Math.PI * 2;

function shadowTexture(dark) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  const k = dark ? '0,0,0' : '20,17,15';
  r.addColorStop(0, `rgba(${k},${dark ? 0.55 : 0.32})`);
  r.addColorStop(0.5, `rgba(${k},${dark ? 0.2 : 0.1})`);
  r.addColorStop(1, `rgba(${k},0)`);
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export function createViewer(stage, { srcs, still = false, finish = 'natural', dark = false, onReady, onDrag } = {}) {
  const canvas = stage.querySelector('canvas');
  if (!canvas || !srcs?.length) return null;

  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  const coarse = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 2 : 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const key = new DirectionalLight(0xffffff, 1.4);
  key.position.set(2.5, 4, 5);
  const rim = new DirectionalLight(0xfff1e0, 2.4);
  rim.position.set(-3, 2.5, -4);
  const fill = new DirectionalLight(0xe8f4ff, 0.6);
  fill.position.set(-4, -1, 3);
  scene.add(key, rim, fill);

  const camera = new PerspectiveCamera(22, 1, 0.1, 60);
  const rig = new Group();
  scene.add(rig);

  const kit = phoneKit({ finish, back: true });
  const ph = buildPhone(kit);
  rig.add(ph.group);

  const shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({
    map: shadowTexture(dark), transparent: true, depthWrite: false, toneMapped: false,
  }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -H / 2 - 0.09;
  shadow.scale.set(1.5, 0.42, 1);
  scene.add(shadow);

  // Capturas: a primeira já, as outras logo a seguir
  const loader = new TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const tex = new Array(srcs.length).fill(null);
  const waiting = new Map();
  function load(i) {
    if (tex[i] || waiting.has(i)) return waiting.get(i);
    const p = new Promise((res) => {
      loader.load(srcs[i], (t) => {
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = maxAniso;
        tex[i] = t;
        res(t);
      }, undefined, () => res(null));
    });
    waiting.set(i, p);
    return p;
  }

  function layout() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tanH = Math.tan((camera.fov * Math.PI) / 360);
    const needH = H * 1.2;
    const needW = 0.72 * 1.55;
    const dist = Math.max(needH / (2 * tanH), needW / (2 * tanH * camera.aspect));
    camera.position.set(0, 0.04, dist);
    camera.lookAt(0, -0.02, 0);
    camera.updateProjectionMatrix();
  }

  // Estado
  let isStill = still;
  let clock = 0;
  let yaw = 0;          // rotação mostrada
  let vel = 0;          // velocidade depois de largar
  let target = 0;       // para onde volta quando ninguém mexe
  let idle = 0;         // segundos sem toque
  let kickT = 1;        // pequena volta quando o ecrã muda
  const YAW_MAX = 0.7;  // ~40°: nunca chega às costas, mesmo com o balanço e a inclinação
  // Para lá do limite, o arrasto custa mais (elástico) e não passa de YAW_MAX + 0,18.
  const limit = (v) => {
    const a = Math.abs(v);
    return a <= YAW_MAX ? v : Math.sign(v) * (YAW_MAX + Math.min(0.18, (a - YAW_MAX) * 0.3));
  };
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  let current = -1;

  let down = null;
  canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, yaw, t: performance.now(), lx: e.clientX };
    vel = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ponteiro já largado */ }
    onDrag?.();
    kick();
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    // Com o dedo preso (pointer capture) o ponteiro pode sair do canvas: a inclinação fica em [-1, 1].
    tilt.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    tilt.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    if (down) {
      const now = performance.now();
      const k = 4.2 / Math.max(260, r.width);
      yaw = limit(down.yaw + (e.clientX - down.x) * k);
      const dt = Math.max(8, now - down.t);
      vel = ((e.clientX - down.lx) * k) / (dt / 1000);
      down.t = now;
      down.lx = e.clientX;
      idle = 0;
    }
    kick();
  });
  const release = () => {
    if (!down) return;
    down = null;
    vel = Math.max(-9, Math.min(9, vel));
    idle = 0;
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
    let busy = ph.step(dt);
    if (!down) {
      idle += dt;
      if (Math.abs(yaw) > YAW_MAX) { // largou no elástico: volta ao limite
        yaw += (Math.sign(yaw) * YAW_MAX - yaw) * Math.min(1, dt * 8);
        vel = 0;
        busy = true;
      } else if (Math.abs(vel) > 0.02) {
        yaw = Math.max(-YAW_MAX, Math.min(YAW_MAX, yaw + vel * dt));
        if (Math.abs(yaw) >= YAW_MAX) vel = 0;
        vel *= Math.pow(0.04, dt); // abranda
        busy = true;
      } else {
        vel = 0;
        // ao fim de 2,6 s parado, volta a mostrar o ecrã
        if (idle > 2.6) {
          target = Math.round(yaw / TAU) * TAU;
          yaw += (target - yaw) * Math.min(1, dt * 3.2);
          if (Math.abs(target - yaw) > 0.001) busy = true;
          else { yaw = target - Math.round(target / TAU) * TAU; }
        }
      }
    }
    if (kickT < 1) { kickT = Math.min(1, kickT + dt / 0.9); busy = true; }
    const flourish = Math.sin(kickT * Math.PI) * 0.42 * (1 - kickT * 0.4);
    if (!isStill) clock += dt;
    tilt.x += (tilt.tx - tilt.x) * 0.07;
    tilt.y += (tilt.ty - tilt.y) * 0.07;
    const sway = isStill ? 0 : Math.sin(clock * 0.55) * 0.16;
    // Tudo somado (arrasto, floreado, balanço, inclinação) fica abaixo de ~63°: as costas nunca aparecem.
    const ry = 1.1 * Math.tanh((yaw + flourish + sway + tilt.x * 0.22) / 1.1);
    const rx = (isStill ? 0 : Math.sin(clock * 0.7) * 0.025) + tilt.y * 0.12 - 0.03;
    rig.rotation.set(rx, ry, isStill ? 0 : Math.sin(clock * 0.45) * 0.012);
    rig.position.y = isStill ? 0 : Math.sin(clock * 0.9) * 0.018;
    ph.light(ry, rx);
    renderer.render(scene, camera);
    const moving = busy || Math.abs(tilt.tx - tilt.x) > 0.001 || Math.abs(tilt.ty - tilt.y) > 0.001;
    settled = moving ? 0 : settled + 1;
    if (visible && (!isStill || settled < 3)) raf = requestAnimationFrame(frame);
  }
  function kick() {
    if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  async function show(i, { flourish = true } = {}) {
    if (i === current) return;
    current = i;
    const t = await load(i);
    if (!t || current !== i) return;
    const animating = ph.fadeTo(t);
    if (animating && flourish && !isStill && !down && Math.abs(vel) < 0.05) kickT = 0;
    kick();
    // a seguinte fica já carregada
    if (i + 1 < srcs.length) load(i + 1);
  }

  load(0).then((t) => {
    if (t) { ph.setTexture(t); current = 0; }
    layout();
    renderer.render(scene, camera);
    onReady?.();
    kick();
    const rest = () => srcs.forEach((_, i) => load(i));
    if ('requestIdleCallback' in window) requestIdleCallback(rest, { timeout: 2500 }); else setTimeout(rest, 1200);
  });

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, { rootMargin: '60px' }).observe(stage);
  new ResizeObserver(() => { layout(); kick(); }).observe(canvas);

  return {
    show,
    setStill(v) { isStill = v; kick(); },
  };
}
