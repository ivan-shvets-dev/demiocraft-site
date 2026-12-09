import '@fontsource-variable/inter';
import './style.css';
import './pages.css';
import './dia.css';
import './acabamento.css';
import { createGlow } from './glow.js';

const root = document.documentElement;
const systemReduced = root.dataset.motion === 'reduced';
let motion = systemReduced ? 'reduced' : 'on'; // on | paused | reduced
const moving = () => motion === 'on';
const saveData = !!navigator.connection?.saveData;
const pad = (n) => String(n).padStart(2, '0');

/* Textos que o script escreve, nas duas línguas (a página diz qual pelo atributo lang). */
const T = root.lang.startsWith('en')
  ? { menu: 'Menu', close: 'Close', pause: 'Pause motion', resume: 'Resume motion', copy: 'Copy', copied: 'Copied', copyFail: 'Select and copy',
      soundOn: 'Play with sound', soundOff: 'Mute', shots: 'Saldray screens', prev: 'Previous screen', next: 'Next screen',
      zoomIn: 'Zoom in', zoomOut: 'Zoom out', toNight: 'Switch to night', toDay: 'Switch to day',
      mailSubject: 'Request to DemioCraft', mailHello: 'Hello,', mailNeed: 'I need:', mailWhen: 'Timeline:',
      mailWhat: 'What we do:', mailWant: 'What I would like:', mailBye: 'Thank you,' }
  : { menu: 'Menu', close: 'Fechar', pause: 'Pausar movimento', resume: 'Retomar movimento', copy: 'Copiar', copied: 'Copiado', copyFail: 'Selecione e copie',
      soundOn: 'Ouvir com som', soundOff: 'Sem som', shots: 'Ecrãs do Saldray', prev: 'Ecrã anterior', next: 'Ecrã seguinte',
      zoomIn: 'Ampliar', zoomOut: 'Reduzir', toNight: 'Ver de noite', toDay: 'Ver de dia',
      mailSubject: 'Pedido à DemioCraft', mailHello: 'Olá,', mailNeed: 'Preciso de:', mailWhen: 'Para quando:',
      mailWhat: 'O que fazemos:', mailWant: 'O que gostava de ter:', mailBye: 'Obrigado,' };
const finePointer = matchMedia('(pointer: fine)').matches;

function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}
const afterLoad = (fn) => (document.readyState === 'complete' ? fn() : addEventListener('load', fn, { once: true }));
// O deslizar suave (style.css) só liga depois de carregar: um endereço com #capítulo abre já no sítio certo.
afterLoad(() => requestAnimationFrame(() => root.classList.add('is-ready')));

/* ---------- Dia e noite: o <head> já escolheu (site-parts.js, time); aqui troca-se o símbolo
   branco pelo escuro de dia, e muda-se com a página aberta quando o sol nasce ou se põe ---------- */
const isDay = () => root.dataset.time === 'day';
function symbolsForTime() {
  for (const img of document.querySelectorAll('img[src*="DemioCraft-symbol"]')) {
    const want = isDay() ? '/brand/DemioCraft-symbol.svg' : '/brand/DemioCraft-symbol-white.svg';
    if (img.getAttribute('src') !== want) img.setAttribute('src', want);
  }
}
symbolsForTime();
let onTimeChange = () => {};
let glows = []; // as luzes das aberturas e do contacto, com «dither» (glow.js)
const modeBtn = document.querySelector('[data-mode]');
function labelMode() {
  if (!modeBtn) return;
  const label = isDay() ? T.toNight : T.toDay;
  modeBtn.setAttribute('aria-label', label);
  modeBtn.title = label;
}
// quick = clique no botão (0,45 s); sem quick = nascer ou pôr do sol com a página aberta (1,2 s).
function applyTime(next, quick = false) {
  if (next === root.dataset.time) return;
  const cls = quick ? 'is-flipping' : 'is-turning';
  root.classList.remove('is-flipping', 'is-turning');
  root.classList.add(cls);
  root.dataset.time = next;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta?.dataset.night === '#14110F') meta.content = next === 'day' ? '#E7E2D9' : '#14110F';
  symbolsForTime();
  labelMode();
  onTimeChange();
  glows.forEach((g) => g.retheme(quick ? 600 : 1400)); // voltam quando a transição de cor acabar
  clearTimeout(applyTime.t);
  applyTime.t = setTimeout(() => root.classList.remove(cls), quick ? 600 : 1400);
}
labelMode();
// O botão: quem visita escolhe (fica guardado neste browser); se escolher o que a hora já dava, volta ao automático.
modeBtn?.addEventListener('click', () => {
  const next = isDay() ? 'night' : 'day';
  window.demioEscolher?.(next === 'day');
  applyTime(next, true);
});
setInterval(() => {
  if (typeof window.demioDia === 'function') applyTime(window.demioDia() ? 'day' : 'night');
}, 60_000);

/* ---------- Aparecer ao descer: o que já está à vista fica, o resto entra ---------- */
const reveals = [...document.querySelectorAll('[data-reveal]')];
for (const el of reveals) {
  if (!el.style.getPropertyValue('--i')) {
    const sibs = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal'));
    el.style.setProperty('--i', String(sibs.indexOf(el) % 6));
  }
  if (el.getBoundingClientRect().top < innerHeight * 0.95) el.classList.add('is-in');
}
root.classList.add('js');
const rio = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('is-in');
    rio.unobserve(e.target);
  }
}, { rootMargin: '0px 0px -8% 0px' });
reveals.forEach((el) => { if (!el.classList.contains('is-in')) rio.observe(el); });

/* ---------- Cabeçalho que muda com o capítulo + dock ---------- */
const header = document.querySelector('.top');
const sections = [...document.querySelectorAll('main > section, .foot')];
const chapters = [...document.querySelectorAll('main > section[data-name]')];
chapters.forEach((s, i) => { if (!s.dataset.chapter) s.dataset.chapter = pad(i + 1); });
const chapterNo = document.querySelector('[data-chapter-no]');
const chapterName = document.querySelector('[data-chapter-name]');
const chapterTotal = document.querySelector('[data-chapter-total]');
if (chapterTotal) chapterTotal.textContent = `/${pad(chapters.length)}`;
const hashLinks = [...document.querySelectorAll('.top__nav a[href^="#"]')];
const themeOf = (el) =>
  el.classList.contains('theme-marble') ? 'light' : el.classList.contains('theme-cream') ? 'cream' : 'ink';

let lastChapter = '';
let currentSection = sections[0];
// Em todas as larguras, o botão de pausa sai ao descer (não tapa texto, «+» nem setas) e volta ao subir
// e perto do topo. Entre 861 e 1440 px o disco fica em parte sobre a coluna do texto.
// No telemóvel (até 560 px) o primeiro ecrã não tem o disco: ficaria sobre o fim do texto da abertura.
// Aparece ao subir depois de passar três quartos do primeiro ecrã (pages.css esconde-o antes de o script correr).
const dockEl = document.querySelector('.dock');
const narrowDock = matchMedia('(max-width: 560px)');
let lastY = window.scrollY;
function dockAway() {
  const y = window.scrollY;
  if (!dockEl) return;
  if (narrowDock.matches && y < innerHeight * 0.75) dockEl.classList.add('is-away');
  else if (y < 160 || y < lastY - 6) dockEl.classList.remove('is-away');
  else if (y > lastY + 6) dockEl.classList.add('is-away');
  if (Math.abs(y - lastY) > 6) lastY = y;
}
function onScroll() {
  dockAway();
  if (!header) return;
  header.classList.toggle('is-top', window.scrollY < 8);
  // A cor do cabeçalho é a do capítulo logo abaixo dele. Os saltos para um capítulo (#trabalho, #contacto…)
  // param com o topo do capítulo exatamente na borda de baixo do cabeçalho (scroll-padding-top em style.css):
  // por isso a sonda fica 1 px abaixo dessa borda, e não a meio do cabeçalho (lá ainda está o capítulo anterior).
  const probeTop = header.offsetHeight + 1;
  const probeMid = innerHeight * 0.42;
  let under = sections[0];
  let current = chapters[0] || sections[0];
  for (const s of sections) {
    const r = s.getBoundingClientRect();
    if (r.top <= probeTop && r.bottom > probeTop) under = s;
    if (r.top <= probeMid && r.bottom > probeMid && s.dataset.chapter) current = s;
  }
  if (under && menu?.hidden !== false) header.dataset.theme = themeOf(under);
  currentSection = current;
  if (current && current.dataset.chapter !== lastChapter) {
    lastChapter = current.dataset.chapter;
    if (chapterNo) chapterNo.textContent = current.dataset.chapter;
    if (chapterName) chapterName.textContent = current.dataset.name;
    hashLinks.forEach((a) => a.setAttribute('aria-current', String(a.hash === `#${current.id}`)));
  }
}

/* ---------- Menu no telemóvel ---------- */
const menuBtn = document.querySelector('.top__menu');
const menu = document.getElementById('menu');
function setMenu(open) {
  menu.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.textContent = open ? T.close : T.menu;
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) {
    header.dataset.theme = 'ink';
    menu.querySelector('a')?.focus();
  } else onScroll();
}
if (menuBtn && menu) {
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
}

let ticking = false;
addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { onScroll(); riseScreens(); ticking = false; });
}, { passive: true });
addEventListener('resize', onScroll);
// depois de um salto por âncora (botões da abertura, menu, endereço com #capítulo), mesmo sem evento de scroll
addEventListener('hashchange', () => requestAnimationFrame(onScroll));
if ('onscrollend' in window) addEventListener('scrollend', onScroll);
afterLoad(() => requestAnimationFrame(onScroll));

/* ---------- Vídeos em ciclo: só carregam e tocam quando estão à vista ---------- */
const loops = [...document.querySelectorAll('video[loop]')];
const inView = new WeakMap();
function sync(v) {
  if (inView.get(v) && moving()) {
    if (v.preload === 'none') v.preload = 'auto';
    const p = v.play();
    if (p) p.catch(() => {});
  } else if (!v.paused) {
    v.pause();
  }
}
const vio = new IntersectionObserver((entries) => {
  for (const e of entries) { inView.set(e.target, e.isIntersecting); sync(e.target); }
}, { threshold: 0.3 });
loops.forEach((v) => vio.observe(v));

/* ---------- Filmes (o principal e o Manifesto): começam sozinhos, sem som; um toque liga o som.
   Só um filme toca com som de cada vez. ---------- */
const films = [...document.querySelectorAll('.media--film')].map((film) => {
  const v = film.querySelector('video');
  const playBtn = film.querySelector('.film__play');
  const soundBtn = film.querySelector('.film__sound');
  const soundLabel = soundBtn?.querySelector('[data-sound-label]');
  let filmIn = false;
  let mode = 'idle'; // idle: botão grande · auto: em ciclo, sem som · sound: do início, com som · manual: controlos nativos

  const setMode = (m) => {
    mode = m;
    film.classList.toggle('is-auto', m === 'auto' || m === 'sound');
    film.classList.toggle('is-sound', m === 'sound');
    film.classList.toggle('is-playing', m === 'manual');
    v.controls = m === 'manual';
    v.loop = m === 'auto';
    v.muted = m !== 'sound' && m !== 'manual';
    if (soundBtn) {
      soundBtn.hidden = !(m === 'auto' || m === 'sound');
      soundBtn.setAttribute('aria-pressed', String(m === 'sound'));
      if (soundLabel) soundLabel.textContent = m === 'sound' ? T.soundOff : T.soundOn;
    }
  };
  const play = () => { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); };
  const canAuto = () => moving() && !saveData && !!soundBtn;

  const sync = () => {
    if (mode === 'manual') return;
    if (filmIn && canAuto()) {
      if (mode === 'idle') setMode('auto');
      play();
    } else {
      if (!v.paused) v.pause();
      if (mode === 'sound' && !filmIn) setMode('auto');
      if (!canAuto() && mode !== 'idle') setMode('idle');
    }
  };
  // Outro filme ligou o som: este volta a tocar sem som (ou para, se estava com controlos)
  const hush = () => {
    if (mode === 'sound') { setMode('auto'); sync(); }
    else if (mode === 'manual') { v.pause(); setMode(canAuto() ? 'auto' : 'idle'); sync(); }
  };
  const loud = () => films.forEach((f) => f.v !== v && f.hush());

  playBtn?.addEventListener('click', () => {
    loud();
    setMode('manual');
    v.currentTime = 0;
    play();
    v.focus();
  });
  soundBtn?.addEventListener('click', () => {
    if (mode === 'sound') { setMode('auto'); return; }
    loud();
    setMode('sound');
    v.currentTime = 0;
    play();
  });
  v.addEventListener('ended', () => {
    if (mode === 'sound' || mode === 'manual') {
      if (mode === 'manual') v.load();
      setMode(canAuto() ? 'auto' : 'idle');
      sync();
    }
  });
  new IntersectionObserver(([e]) => { filmIn = e.isIntersecting; sync(); }, { threshold: 0.5 }).observe(film);
  return { v, sync, hush };
});
const filmSync = () => films.forEach((f) => f.sync());

/* ---------- Abertura 3D (carrega depois do texto) ----------
   Com movimento, o símbolo em SVG fica escondido desde o início (style.css), para não se ver o logótipo
   montado e logo a seguir as lâminas afastadas. Sem WebGL, ou se o 3D falhar, «no-gl» volta a mostrá-lo. */
const hero = document.querySelector('.hero');
const canvas = document.querySelector('.hero__canvas');
let forge = null;
const noGL = () => root.classList.add('no-gl');
// as luzes vermelhas sem anéis no Safari (abertura, aberturas das outras páginas e contacto): o mesmo degradê
// do CSS, pintado com «dither» depois de carregar (cada uma só quando está perto do ecrã)
afterLoad(() => {
  glows = [...document.querySelectorAll('.hero, .phero, .contact')].map(createGlow).filter(Boolean);
});
if (hero && canvas && !webglOK()) noGL();
else if (hero && canvas) {
  // rede de segurança: se o 3D não ficar pronto em 8 s com a página à vista, mostra o símbolo em SVG
  const watch = () => {
    if (hero.classList.contains('is-3d')) return;
    if (document.hidden) setTimeout(watch, 2000);
    else noGL();
  };
  afterLoad(() => import('./forge.js').then(({ createForge }) => {
    forge = createForge(canvas, { still: !moving(), onReady: () => hero.classList.add('is-3d') });
    onTimeChange = () => forge?.setDay?.(isDay());
    setTimeout(watch, 8000);
  }).catch(noGL));
}

/* ---------- Página inicial: os ecrãs do Saldray em iPhones 3D ---------- */
const phonesList = document.querySelector('.phones');
let phones3d = null;
if (phonesList && webglOK()) {
  const stage = document.createElement('div');
  stage.className = 'phones-stage';
  phonesList.before(stage);
  const cv = document.createElement('canvas');
  cv.className = 'phones-stage__canvas';
  cv.setAttribute('aria-hidden', 'true');
  const cap = document.createElement('p');
  cap.className = 'phones-stage__cap';
  cap.setAttribute('aria-hidden', 'true');
  const capNo = document.createElement('span');
  const capText = document.createElement('b');
  cap.append(capNo, capText);
  stage.append(phonesList, cv, cap);
  const captions = [...phonesList.querySelectorAll('li p')].map((p) => p.textContent);
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    import('./phones3d.js').then(({ createPhones }) => {
      phones3d = createPhones(stage, {
        still: !moving(),
        onFocus: (i) => {
          capNo.textContent = `${pad(i + 1)} / ${pad(captions.length)}`;
          capText.textContent = captions[i];
        },
        onReady: () => stage.classList.add('is-3d'),
      });
    }).catch(() => {});
  }, { rootMargin: '700px 0px' });
  io.observe(stage);
}

/* ---------- Página do Saldray: o telemóvel acompanha a leitura ---------- */
const tour = document.querySelector('.tour');
let viewer = null;
if (tour) {
  const names = (tour.dataset.screens || '').split(',').filter(Boolean);
  const dir = tour.dataset.langDir || 'pt';
  const src = (n, w) => `/media/saldray/${dir}/${n}-${w}.webp`;
  const small = innerWidth < 860;
  const stage = tour.querySelector('.tour__stage');
  const flatImg = tour.querySelector('.tour__flat img');
  const noEl = tour.querySelector('[data-tour-no]');
  const totalEl = tour.querySelector('[data-tour-total]');
  const hint = tour.querySelector('.tour__hint');
  const steps = [...tour.querySelectorAll('.tour__step')];
  if (totalEl) totalEl.textContent = pad(names.length);
  let cur = 0;

  const showFlat = (i) => {
    if (!flatImg) return;
    const img = new Image();
    img.src = src(names[i], 480);
    img.decode().catch(() => {}).then(() => {
      if (cur !== i) return;
      flatImg.style.opacity = '0';
      setTimeout(() => { if (cur === i) { flatImg.src = img.src; flatImg.style.opacity = ''; } }, 160);
    });
  };
  const showScreen = (i) => {
    if (i === cur || !(i in names)) return;
    cur = i;
    if (noEl) noEl.textContent = pad(i + 1);
    if (viewer) viewer.show(i);
    else showFlat(i);
  };
  const band = matchMedia('(max-width: 860px)').matches ? '-60% 0px -28% 0px' : '-46% 0px -46% 0px';
  const sio = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      steps.forEach((s) => s.classList.toggle('is-active', s === e.target));
      showScreen(Number(e.target.dataset.screen) || 0);
    }
  }, { rootMargin: band });
  steps.forEach((s) => sio.observe(s));

  if (stage && webglOK()) {
    afterLoad(() => import('./viewer3d.js').then(({ createViewer }) => {
      viewer = createViewer(stage, {
        srcs: names.map((n) => src(n, small ? 480 : 1080)),
        still: !moving(),
        onReady: () => {
          tour.classList.add('is-3d');
          viewer?.show(cur);
          if (hint && finePointer) hint.hidden = false;
        },
        onDrag: () => { if (hint) hint.hidden = true; },
      });
    }).catch(() => {}));
  }
}

/* ---------- Galeria: ampliar um ecrã, passar ao seguinte, aproximar ---------- */
const gallery = document.querySelector('[data-gallery]');
if (gallery) {
  const shots = [...gallery.querySelectorAll('.shot')];
  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.setAttribute('aria-label', T.shots);
  const bar = document.createElement('div');
  bar.className = 'lightbox__bar';
  const capP = document.createElement('p');
  const capNo = document.createElement('b');
  const capText = document.createElement('span');
  capP.append(capNo, capText);
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'lightbox__btn lightbox__close';
  closeBtn.textContent = T.close;
  bar.append(capP, closeBtn);
  const view = document.createElement('div');
  view.className = 'lightbox__view';
  const img = document.createElement('img');
  img.className = 'lightbox__img';
  img.draggable = false;
  img.decoding = 'async';
  view.append(img);
  const nav = document.createElement('div');
  nav.className = 'lightbox__nav';
  const mk = (label, text) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lightbox__btn';
    b.setAttribute('aria-label', label);
    b.textContent = text;
    nav.append(b);
    return b;
  };
  const prevBtn = mk(T.prev, '←');
  const zoomBtn = mk(T.zoomIn, '+');
  const nextBtn = mk(T.next, '→');
  dlg.append(bar, view, nav);
  document.body.append(dlg);

  let at = 0;
  let z = 1;
  let px = 0;
  let py = 0;
  const apply = () => {
    img.style.setProperty('--z', z);
    img.style.setProperty('--px', `${px}px`);
    img.style.setProperty('--py', `${py}px`);
    dlg.classList.toggle('is-zoomed', z > 1);
    zoomBtn.textContent = z > 1 ? '−' : '+';
    zoomBtn.setAttribute('aria-label', z > 1 ? T.zoomOut : T.zoomIn);
  };
  const clampPan = () => {
    const w = img.offsetWidth;
    const h = img.offsetHeight;
    const mx = Math.max(0, (w * z - view.clientWidth) / 2 + 24);
    const my = Math.max(0, (h * z - view.clientHeight) / 2 + 24);
    px = Math.max(-mx, Math.min(mx, px));
    py = Math.max(-my, Math.min(my, py));
  };
  const zoomAt = (cx, cy) => {
    if (z > 1) { z = 1; px = 0; py = 0; apply(); return; }
    const r = img.getBoundingClientRect();
    const dx = cx == null ? 0 : cx - (r.left + r.width / 2);
    const dy = cy == null ? 0 : cy - (r.top + r.height / 2);
    z = 2.2;
    px = -(z - 1) * dx;
    py = -(z - 1) * dy;
    clampPan();
    apply();
  };
  const preload = (i) => { const im = new Image(); im.src = shots[i].dataset.full; };
  const open = (i, fade) => {
    at = (i + shots.length) % shots.length;
    const shot = shots[at];
    const thumb = shot.querySelector('img');
    z = 1; px = 0; py = 0; apply();
    capNo.textContent = `${pad(at + 1)} / ${pad(shots.length)}`;
    capText.textContent = shot.querySelector('.shot__cap')?.lastChild?.textContent || '';
    img.alt = thumb?.alt || '';
    const next = shot.dataset.full;
    if (fade) img.classList.add('is-swap');
    if (!img.src) img.src = thumb.currentSrc || thumb.src; // mostra já a imagem pequena
    const full = new Image();
    full.src = next;
    full.decode().catch(() => {}).then(() => {
      if (shots[at].dataset.full !== next) return;
      img.src = next;
      img.classList.remove('is-swap');
    });
    preload((at + 1) % shots.length);
    preload((at - 1 + shots.length) % shots.length);
  };
  const close = () => dlg.close();
  dlg.addEventListener('close', () => {
    root.style.overflow = '';
    img.removeAttribute('src');
    shots[at]?.focus();
  });
  shots.forEach((s, i) => s.addEventListener('click', () => {
    open(i, false);
    root.style.overflow = 'hidden';
    dlg.showModal();
    closeBtn.focus();
  }));
  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', () => open(at - 1, true));
  nextBtn.addEventListener('click', () => open(at + 1, true));
  zoomBtn.addEventListener('click', () => zoomAt());
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); open(at + 1, true); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); open(at - 1, true); }
    else if (e.key === '+' || e.key === '=') zoomAt();
    else if (e.key === '-' && z > 1) zoomAt();
  });

  // arrastar: com zoom move a imagem; sem zoom passa de ecrã; um toque aproxima ou fecha
  let down = null;
  view.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, px, py, moved: false };
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    if (Math.hypot(dx, dy) > 6) down.moved = true;
    if (z > 1 && down.moved) {
      dlg.classList.add('is-panning');
      px = down.px + dx;
      py = down.py + dy;
      clampPan();
      apply();
    }
  });
  const end = (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    const wasMoved = down.moved;
    down = null;
    dlg.classList.remove('is-panning');
    if (e.type === 'pointercancel') return;
    if (z === 1 && wasMoved && Math.abs(dx) > 50) { open(at + (dx < 0 ? 1 : -1), true); return; }
    if (wasMoved) return;
    const r = img.getBoundingClientRect();
    const onImg = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (onImg) zoomAt(e.clientX, e.clientY);
    else if (z > 1) zoomAt();
    else close();
  };
  view.addEventListener('pointerup', end);
  view.addEventListener('pointercancel', end);
}

/* ---------- Vídeos e projetos: levantam-se em perspetiva e inclinam-se para o rato ---------- */
const screens = [...document.querySelectorAll('.work .media, .media--bot, .project .media')];
function riseScreens() {
  if (!moving()) return;
  for (const m of screens) {
    const r = m.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) continue;
    const k = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.6)));
    m.style.setProperty('--rise', k.toFixed(3));
  }
}
if (finePointer) {
  for (const m of screens) {
    const glare = document.createElement('i');
    glare.className = 'media__glare';
    glare.setAttribute('aria-hidden', 'true');
    m.append(glare);
    m.addEventListener('pointermove', (e) => {
      if (!moving()) return;
      const r = m.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      m.style.setProperty('--ry', `${((x - 0.5) * 3).toFixed(2)}deg`);
      m.style.setProperty('--rx', `${((0.5 - y) * 2).toFixed(2)}deg`);
      m.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
      m.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
      m.classList.add('is-tilting');
    });
    m.addEventListener('pointerleave', () => {
      m.style.setProperty('--ry', '0deg');
      m.style.setProperty('--rx', '0deg');
      m.classList.remove('is-tilting');
    });
  }
}

/* ---------- Pausar movimento ---------- */
const pauseBtn = document.querySelector('.dock__pause');
const pauseLabel = document.querySelector('[data-pause-label]');
function applyMotion() {
  root.dataset.motion = motion;
  const stopped = !moving();
  pauseBtn?.setAttribute('aria-pressed', String(stopped));
  if (pauseLabel) pauseLabel.textContent = stopped ? T.resume : T.pause;
  if (pauseBtn) pauseBtn.title = stopped ? T.resume : T.pause; // o botão só mostra o ícone
  loops.forEach(sync);
  filmSync();
  forge?.setStill(stopped);
  phones3d?.setStill(stopped);
  viewer?.setStill(stopped);
}
pauseBtn?.addEventListener('click', () => {
  motion = moving() ? 'paused' : 'on';
  applyMotion();
});
applyMotion();
onScroll();
riseScreens();

/* ---------- Copiar o email ---------- */
/* ---------- Bobina do trabalho: as imagens carregam um pouco antes de a bobina aparecer
   (o corte lateral esconde-as do carregamento preguiçoso do browser) e a bobina pára fora do ecrã ---------- */
const reel = document.querySelector('.reel');
if (reel) {
  let loaded = false;
  new IntersectionObserver(([e]) => {
    reel.classList.toggle('is-off', !e.isIntersecting);
    if (e.isIntersecting && !loaded) {
      loaded = true;
      reel.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; });
    }
  }, { rootMargin: '700px 0px' }).observe(reel);
}

/* ---------- Pedido rápido: as escolhas escrevem o assunto e o corpo do email ---------- */
document.querySelectorAll('[data-brief]').forEach((box) => {
  const send = box.querySelector('[data-brief-send]');
  if (!send) return;
  const to = send.getAttribute('href').replace(/^mailto:/, '').split('?')[0];
  const update = () => {
    const needs = [...box.querySelectorAll('input[name="brief-need"]:checked')].map((i) => i.value);
    const when = box.querySelector('input[name="brief-when"]:checked')?.value || '';
    const subject = needs.length ? `${T.mailSubject}: ${needs.join(' + ')}` : T.mailSubject;
    const body = [T.mailHello, '', `${T.mailNeed} ${needs.join(', ')}`, `${T.mailWhen} ${when}`, '',
      T.mailWhat, '', '', T.mailWant, '', '', T.mailBye, ''].join('\r\n');
    send.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };
  box.addEventListener('change', update);
  update();
});

document.querySelectorAll('[data-copy]').forEach((b) => {
  b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      b.textContent = T.copied;
    } catch {
      b.textContent = T.copyFail;
    }
    setTimeout(() => { b.textContent = T.copy; }, 2200);
  });
});

/* ---------- Páginas: pedir a seguinte antes do clique, para abrir de imediato ---------- */
if (!saveData) {
  const asked = new Set([location.pathname]);
  const want = (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || a.target === '_blank' || a.origin !== location.origin || asked.has(a.pathname)) return;
    if (!a.pathname.endsWith('/')) return;
    asked.add(a.pathname);
    const l = document.createElement('link');
    l.rel = 'prefetch';
    l.href = a.pathname;
    document.head.append(l);
  };
  document.addEventListener('pointerover', want, { passive: true });
  document.addEventListener('touchstart', want, { passive: true });
  document.addEventListener('focusin', want);
}

/* ---------- Mudar de língua: abre a outra versão no mesmo capítulo ---------- */
document.querySelectorAll('[data-lang-switch]').forEach((a) => {
  a.addEventListener('click', () => {
    const u = new URL(a.href);
    const alt = currentSection && currentSection !== sections[0] ? currentSection.dataset.alt : '';
    u.hash = alt ? `#${alt}` : '';
    a.href = u.toString();
  });
});
