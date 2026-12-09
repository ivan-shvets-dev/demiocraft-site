// Um iPhone em 3D, com as proporções de um iPhone Pro atual (71,5 × 150 × 8,75 mm).
// Usado pelos cinco telemóveis da página inicial (phones3d.js) e pelo telemóvel da página do Saldray (viewer3d.js).
//
// Peças: aro de titânio com as arestas arredondadas, vidro preto à frente (a moldura do ecrã),
// ecrã sem luz própria (a captura aparece com as cores certas), reflexo no vidro, Dynamic Island,
// botões laterais e, se pedido, as costas com o bloco das câmaras.
import {
  Group, Shape, ExtrudeGeometry, ShapeGeometry, Mesh, MeshPhysicalMaterial, MeshBasicMaterial,
  CapsuleGeometry, CylinderGeometry, TorusGeometry, CircleGeometry,
  CanvasTexture, SRGBColorSpace, AdditiveBlending, ClampToEdgeWrapping,
} from 'three';

export const W = 0.72;                       // largura (71,5 mm)
const EDGE = 0.012;                          // aresta arredondada do aro, vista de frente
const EDGE_Z = 0.016;                        // e de lado
const BEZEL = 0.0125;                        // vidro preto entre o aro e o ecrã
export const SW = W - 2 * (EDGE + BEZEL);    // ecrã: 1206 × 2622 nas capturas
export const SH = SW * (2622 / 1206);
export const H = SH + 2 * (EDGE + BEZEL);    // altura (150 mm)
export const DEPTH = 0.088;                  // espessura (8,75 mm)
const R = 0.116;                             // raio dos cantos do telemóvel
const SR = 0.092;                            // raio dos cantos do ecrã

function roundedRect(w, h, r) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

// UVs de 0 a 1 para uma forma plana (ShapeGeometry dá-as nas unidades da forma)
function planarUV(geo, w, h) {
  const p = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  uv.needsUpdate = true;
  return geo;
}

// Uma faixa de luz em diagonal, que atravessa o vidro quando o telemóvel roda
function sheenTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 40, 256, 472);
  lg.addColorStop(0.0, 'rgba(255,255,255,0)');
  lg.addColorStop(0.38, 'rgba(255,255,255,0)');
  lg.addColorStop(0.47, 'rgba(255,255,255,.55)');
  lg.addColorStop(0.5, 'rgba(255,255,255,.75)');
  lg.addColorStop(0.56, 'rgba(255,255,255,.35)');
  lg.addColorStop(0.66, 'rgba(255,255,255,0)');
  lg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = lg;
  g.fillRect(0, 0, 256, 512);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  return t;
}

const FINISH = {
  natural: { color: 0xbcb5aa, back: 0xd6d0c6 },   // titânio natural
  black: { color: 0x3b3a3c, back: 0x2e2d30 },     // titânio preto
};

// Peças e materiais partilhados por todos os telemóveis da mesma cena
export function phoneKit({ finish = 'natural', back = false } = {}) {
  const f = FINISH[finish] || FINISH.natural;
  const kit = {
    back,
    body: new ExtrudeGeometry(roundedRect(W - 2 * EDGE, H - 2 * EDGE, R - EDGE), {
      depth: DEPTH - 2 * EDGE_Z, steps: 1, curveSegments: 24,
      bevelEnabled: true, bevelThickness: EDGE_Z, bevelSize: EDGE, bevelSegments: 8,
    }),
    frame: new MeshPhysicalMaterial({
      color: f.color, metalness: 1, roughness: 0.3,
      anisotropy: 0.45, anisotropyRotation: Math.PI / 2,
      clearcoat: 0.35, clearcoatRoughness: 0.18,
    }),
    front: planarUV(new ShapeGeometry(roundedRect(W - 2 * EDGE + 0.001, H - 2 * EDGE + 0.001, R - EDGE), 24), W, H),
    frontGlass: new MeshPhysicalMaterial({
      color: 0x060607, metalness: 0, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03,
    }),
    screen: planarUV(new ShapeGeometry(roundedRect(SW, SH, SR), 24), SW, SH),
    sheen: sheenTexture(),
    island: new ShapeGeometry(roundedRect(SW * 0.313, SW * 0.092, SW * 0.046), 12),
    islandMat: new MeshBasicMaterial({ color: 0x030303 }),
    lens: new CircleGeometry(SW * 0.022, 20),
    lensMat: new MeshPhysicalMaterial({ color: 0x0b1020, roughness: 0.1, clearcoat: 1, metalness: 0.2 }),
    buttons: new Map(),
    buttonMat: new MeshPhysicalMaterial({ color: f.color, metalness: 1, roughness: 0.26, clearcoat: 0.3 }),
    controlMat: new MeshPhysicalMaterial({ color: 0x1a1a1c, metalness: 0.4, roughness: 0.18, clearcoat: 1 }),
  };
  kit.body.translate(0, 0, -(DEPTH - 2 * EDGE_Z) / 2);
  if (back) {
    kit.backGlass = new MeshPhysicalMaterial({ color: f.back, metalness: 0, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 });
    const plateau = W * 0.46;
    kit.plateau = plateau;
    kit.plateauGeo = new ExtrudeGeometry(roundedRect(plateau, plateau, 0.075), {
      depth: 0.004, steps: 1, curveSegments: 16, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 4,
    });
    kit.plateauMat = new MeshPhysicalMaterial({ color: f.back, metalness: 0.1, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
    kit.ring = new CylinderGeometry(0.062, 0.064, 0.018, 40);
    kit.ringMat = new MeshPhysicalMaterial({ color: f.color, metalness: 1, roughness: 0.2, clearcoat: 0.5 });
    kit.glassLens = new CircleGeometry(0.05, 40);
    kit.glassLensMat = new MeshPhysicalMaterial({ color: 0x07090f, metalness: 0.3, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 });
    kit.small = new CircleGeometry(0.018, 24);
    kit.flashMat = new MeshPhysicalMaterial({ color: 0xf2ead8, roughness: 0.35, clearcoat: 1 });
    kit.torus = new TorusGeometry(0.05, 0.003, 8, 40);
  }
  return kit;
}

// Um telemóvel. Devolve o grupo e o controlo do ecrã.
export function buildPhone(kit) {
  const g = new Group();
  const zf = DEPTH / 2; // face da frente

  g.add(new Mesh(kit.body, kit.frame));

  const front = new Mesh(kit.front, kit.frontGlass);
  front.position.z = zf + 0.0006;
  g.add(front);

  // Dois ecrãs sobrepostos: o de cima aparece por cima do outro quando a captura muda
  const matA = new MeshBasicMaterial({ color: 0x000000, toneMapped: false });
  const matB = new MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0, depthWrite: false });
  const scrA = new Mesh(kit.screen, matA);
  const scrB = new Mesh(kit.screen, matB);
  scrA.position.z = zf + 0.0012;
  scrB.position.z = zf + 0.0016;
  scrB.visible = false;
  g.add(scrA, scrB);

  // Sem reflexo do ambiente por cima do ecrã: as luzes do RoomEnvironment lavavam o ecrã em certos ângulos.
  // O vidro nota-se pela faixa de luz (sheen) e pelo vidro preto à volta.

  const sheenTex = kit.sheen.clone(); // cada telemóvel tem a sua faixa de luz
  sheenTex.needsUpdate = true;
  const sheenMat = new MeshBasicMaterial({
    map: sheenTex, transparent: true, opacity: 0.09, blending: AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  const sheen = new Mesh(kit.front, sheenMat);
  sheen.position.z = zf + 0.0024;
  g.add(sheen);

  const island = new Mesh(kit.island, kit.islandMat);
  const islandY = SH / 2 - SW * 0.03 - SW * 0.046;
  island.position.set(0, islandY, zf + 0.0026);
  g.add(island);
  const lens = new Mesh(kit.lens, kit.lensMat);
  lens.position.set(SW * 0.105, islandY, zf + 0.0028);
  g.add(lens);

  // Botões: ação e volume à esquerda, lateral e Controlo da Câmara à direita
  const btn = (side, yFromTop, len, mat = kit.buttonMat) => {
    const key = len.toFixed(4);
    if (!kit.buttons.has(key)) kit.buttons.set(key, new CapsuleGeometry(0.011, len - 0.022, 6, 14));
    const m = new Mesh(kit.buttons.get(key), mat);
    m.scale.set(0.55, 1, 1);
    m.position.set(side * (W / 2 - 0.002), H / 2 - yFromTop * H, 0);
    g.add(m);
  };
  btn(-1, 0.205, 0.045 * H);
  btn(-1, 0.29, 0.072 * H);
  btn(-1, 0.365, 0.072 * H);
  btn(1, 0.31, 0.115 * H);
  btn(1, 0.62, 0.06 * H, kit.controlMat);

  if (kit.back) {
    const zb = -DEPTH / 2;
    const backPlate = new Mesh(kit.front, kit.backGlass);
    backPlate.rotation.y = Math.PI;
    backPlate.position.z = zb - 0.0006;
    g.add(backPlate);
    // Bloco das câmaras: em cima, à esquerda de quem vê as costas
    const p = kit.plateau;
    const cx = W / 2 - 0.035 - p / 2;
    const cy = H / 2 - 0.035 - p / 2;
    const plate = new Mesh(kit.plateauGeo, kit.plateauMat);
    plate.rotation.y = Math.PI;
    plate.position.set(cx, cy, zb - 0.0006);
    g.add(plate);
    const zc = zb - 0.0106;
    const lensAt = (x, y) => {
      const ring = new Mesh(kit.ring, kit.ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(cx + x, cy + y, zc + 0.002);
      g.add(ring);
      const gl = new Mesh(kit.glassLens, kit.glassLensMat);
      gl.rotation.y = Math.PI;
      gl.position.set(cx + x, cy + y, zc - 0.0075);
      g.add(gl);
      const t = new Mesh(kit.torus, kit.ringMat);
      t.position.set(cx + x, cy + y, zc - 0.007);
      g.add(t);
    };
    lensAt(p * 0.22, p * 0.22);
    lensAt(p * 0.22, -p * 0.22);
    lensAt(-p * 0.2, 0);
    const flash = new Mesh(kit.small, kit.flashMat);
    flash.rotation.y = Math.PI;
    flash.position.set(cx - p * 0.22, cy + p * 0.3, zc - 0.0004);
    g.add(flash);
    const lidar = new Mesh(kit.small, kit.glassLensMat);
    lidar.rotation.y = Math.PI;
    lidar.position.set(cx - p * 0.22, cy - p * 0.3, zc - 0.0004);
    g.add(lidar);
  }

  // Controlo do ecrã
  let fade = 0;      // 0 → 1 enquanto a nova captura aparece
  let fading = false;
  const api = {
    group: g,
    /** Mostra logo uma captura (sem transição). */
    setTexture(tex) {
      matA.map = tex;
      matA.color.set(0xffffff);
      matA.needsUpdate = true;
    },
    /** Muda de captura com uma dissolvência; devolve true enquanto há algo a animar. */
    fadeTo(tex) {
      if (!matA.map) { api.setTexture(tex); return false; }
      if (matA.map === tex) return false;
      matB.map = tex;
      matB.needsUpdate = true;
      matB.opacity = 0;
      scrB.visible = true;
      fade = 0;
      fading = true;
      return true;
    },
    /** Avança a dissolvência; devolve true se ainda não acabou. */
    step(dt) {
      if (!fading) return false;
      fade = Math.min(1, fade + dt / 0.38);
      matB.opacity = fade * fade * (3 - 2 * fade);
      if (fade >= 1) {
        api.setTexture(matB.map);
        scrB.visible = false;
        matB.opacity = 0;
        fading = false;
      }
      return fading;
    },
    /** A faixa de luz acompanha a rotação. */
    light(yaw, pitch = 0) {
      sheenTex.offset.set(-yaw * 0.55, pitch * 0.4);
      sheenMat.opacity = 0.05 + Math.min(0.08, Math.abs(yaw) * 0.12);
    },
  };
  api.light(0);
  return api;
}

