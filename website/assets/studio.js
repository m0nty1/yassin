/* the museum: a white hall with side galleries, built in code, with the paintings as its only colour.
   walk with WASD or the left thumb, look with the mouse or the right thumb, open a painting by clicking or tapping it */
import * as THREE from './three/three.module.min.js';

const root = document.getElementById('studio');
const ui = {
  intro: document.getElementById('stIntro'), enter: document.getElementById('stEnter'), bar: document.getElementById('stBar'),
  card: document.getElementById('stCard'), title: document.getElementById('stTitle'), cat: document.getElementById('stCat'),
  ask: document.getElementById('stAsk'), facts: document.getElementById('stFacts'), prev: document.getElementById('stPrev'), next: document.getElementById('stNext'), back: document.getElementById('stBack'),
  tour: document.getElementById('stTour'), hint: document.getElementById('stHint'), aim: document.getElementById('stAim'),
  stick: document.getElementById('stStick'), lockBtn: document.getElementById('stLook')
};
const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0 && !matchMedia('(pointer:fine)').matches;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add(touch ? 'touch' : 'mouse');

// ---------- looks ----------
// the same building can be dressed five ways: its floor, its walls, its obelisks and its light. Ayman chose look 1, Limestone morning (Dec 2026); ?look=0 shows the old white-and-oak museum, ?look=2..5 the other options
const SKINS = {
  1: { name: 'Limestone morning', exp: 1.0, bg: '#CFDCE6', fog: [40, 600],
    sky: ['#7FA6CC', '#B9D0E2', '#EFE6D6'], cloud: ['255,255,255', '255,250,240', .5, 160],
    hemi: ['#F8F7F4', '#E8DCC6', 3.25], sun: ['#FFEBD0', 2.0, .42, .34, 46], real: { hemi: .35, sky: '#FFFFFF', ground: '#B8B8B8', sun: 7, sunC: '#FFFFFF', sunEl: 70, sunAz: 180, env: .73, ao: 0, exp: 1.21, pool: 1.35, floorRough: 2.45, floorN: 0, rib: '#C4C4C4', garden: '#C4C4C4' },   // Ayman's numbers from the design editor (13 Dec, 7:15)
    wall: ['#C4C4C4', 'ashlar'], floor: { kind: 'limestone', tile: [8, 8], rough: .62 },
    gravel: ['#E4D9C4', .35], obelisk: 'limestone', pool: .85, glow: .3 },
  2: { name: 'White marble', exp: 1, bg: '#DDE3E8', fog: [40, 420],
    sky: ['#AEBCC9', '#D3DAE0', '#F1F2F2'], cloud: ['255,255,255', '236,240,244', .45, 300],
    hemi: ['#FFFFFF', '#D6D9DC', 2.2], sun: ['#FFF7EA', 1.5, .35, .3, 34],
    wall: ['#FFFFFF', 'smooth'], floor: { kind: 'marble', tile: [2.4, 2.4], rough: .16, env: .55 },
    gravel: ['#E6E3DC', .25], obelisk: 'marble', pool: .7, glow: .2 },
  3: { name: 'Golden hour', exp: 1.02, bg: '#EBD3B8', fog: [34, 380],
    sky: ['#6E8DB2', '#E9C6A4', '#FFE2BC'], cloud: ['255,206,160', '255,232,200', .6, 220],
    hemi: ['#F8EEE2', '#CDB79C', 1.8], sun: ['#FFD3A0', 3.3, .95, .16, 27],
    wall: ['#FFF8EC', 'lime'], floor: { kind: 'chevron', tile: [1.6, 1.6], rough: .48 },
    gravel: ['#E6DAC6', .35], obelisk: 'sandstone', pool: 1, glow: .45 },
  4: { name: 'Evening', exp: 1, bg: '#232B3A', fog: [30, 300],
    sky: ['#0E1524', '#27334A', '#8A6A5C'], cloud: ['20,26,40', '120,110,120', .35, 120], stars: 900,
    hemi: ['#C4C8D4', '#8A7A68', 1.05], sun: ['#C9D4EE', .5, .4, .45, 34],
    wall: ['#FFFDF8', 'smooth'], floor: { kind: 'walnut', tile: [2.2, 5.2], rough: .24, env: .25 },
    gravel: ['#B9AF9E', .3], obelisk: 'basalt', pool: 1.6, glow: 1, dim: .3, city: '#3A4252', uplight: 1 },
  5: { name: 'Soft grey', exp: 1.06, bg: '#D5D6D4', fog: [36, 400],
    sky: ['#B4B8BB', '#D2D4D3', '#E9E8E4'], cloud: ['245,245,243', '190,194,198', .3, 320],
    hemi: ['#FBFBFA', '#CFCAC2', 2.75], sun: ['#FFF4E2', .95, .4, .4, 34],
    wall: ['#F3EFE8', 'smooth'], floor: { kind: 'cement', tile: [6, 6], rough: .42, env: .2 },
    gravel: ['#D6D2CA', .25], obelisk: 'granite', pool: .8, glow: .28 }
};
const LOOK_Q = new URLSearchParams(location.search).get('look'), LOOK_N = LOOK_Q != null ? +LOOK_Q : +(window.STUDIO_LOOK || 1), LOOK = SKINS[LOOK_N] || null;
const mkRnd = s0 => { let s = s0; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
// every stone and board below is drawn so that its edges meet when it repeats
function lookFloor(kind, g, w, h) {
  const rnd = mkRnd(11);
  const mottle = (n, cols, r0, r1, a) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = r0 + rnd() * r1, c = cols[i % cols.length]; for (let ox = -w; ox <= w; ox += w) for (let oy = -h; oy <= h; oy += h) { if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) continue; const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); q.addColorStop(0, `rgba(${c},${a * (.4 + rnd() * .6)})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } } };
  const grainDots = (n, cols, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${cols[i % cols.length]},${a * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 1 + rnd() * 1.6); } };
  if (kind === 'limestone') {          // honed cream limestone in long slabs, laid down the hall with staggered ends
    g.fillStyle = '#E9DFCB'; g.fillRect(0, 0, w, h);
    const nc = 4, cw = w / nc, sl = h / 2;
    for (let c = 0; c < nc; c++) for (let r = -1; r < 2; r++) { const y = r * sl + (c % 2 ? sl / 2 : 0), L = 86 + rnd() * 3.2; g.fillStyle = `hsl(${38 + rnd() * 4},${30 + rnd() * 6}%,${L}%)`; g.fillRect(c * cw, y, cw, sl); }
    mottle(70, ['255,250,238', '196,180,150'], 30, 110, .1); grainDots(9000, ['150,132,104', '255,252,244'], .16);
    for (let i = 0; i < 26; i++) { const y = rnd() * h, x = rnd() * w; g.strokeStyle = `rgba(168,148,116,${.05 + rnd() * .06})`; g.lineWidth = .6 + rnd(); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 20, y + 30 + rnd() * 40, x - 20, y + 80, x + (rnd() - .5) * 30, y + 120 + rnd() * 80); g.stroke(); }
    for (let c = 0; c < nc; c++) { g.fillStyle = 'rgba(120,104,80,.34)'; g.fillRect(c * cw - 1, 0, 2, h); g.fillStyle = 'rgba(255,252,244,.35)'; g.fillRect(c * cw + 1, 0, 1, h); for (let r = -1; r < 3; r++) { const y = r * sl + (c % 2 ? sl / 2 : 0); g.fillStyle = 'rgba(120,104,80,.34)'; g.fillRect(c * cw, y - 1, cw, 2); } }
  } else if (kind === 'marble') {      // white marble in square slabs, with soft grey veins that wander across each one
    g.fillStyle = '#F4F3F1'; g.fillRect(0, 0, w, h);
    mottle(60, ['255,255,255', '206,210,216'], 50, 160, .16);
    g.lineCap = 'round';
    for (let i = 0; i < 20; i++) {
      let x = rnd() * w, y = rnd() * h; const ang = -.6 + rnd() * .5, big = i < 7, a = big ? .3 + rnd() * .14 : .14 + rnd() * .08;
      for (let ox = -w; ox <= w; ox += w) for (let oy = -h; oy <= h; oy += h) {
        const r2 = mkRnd(100 + i); let px = x + ox, py = y + oy;
        g.shadowColor = `rgba(120,126,136,${a})`; g.shadowBlur = big ? 22 : 8; g.strokeStyle = `rgba(128,134,144,${a})`; g.lineWidth = big ? 4 + r2() * 7 : 2;
        g.beginPath(); g.moveTo(px, py);
        for (let k = 0; k < 9; k++) { const d = 70 + r2() * 130, t = ang + (r2() - .5) * 1.1; px += Math.cos(t) * d; py += Math.sin(t) * d; g.lineTo(px, py); }
        g.stroke();
      }
    }
    g.shadowBlur = 0; g.shadowColor = 'transparent';
    for (let k = 0; k < 2; k++) { g.fillStyle = 'rgba(136,140,148,.3)'; g.fillRect(k * w / 2 - 1, 0, 1.6, h); g.fillRect(0, k * h / 2 - 1, w, 1.6); }
  } else if (kind === 'chevron') {     // oak laid in chevrons: short boards meeting in points all the way down the hall
    g.fillStyle = '#B98F5F'; g.fillRect(0, 0, w, h);
    const nc = 4, cw = w / nc, st = h / 16;
    for (let c = 0; c < nc; c++) for (let k = -18; k < 18; k++) {
      const up = c % 2 === 0, x0 = c * cw, y0 = k * st, dy = up ? -cw : cw, L = 58 + rnd() * 9, hue = 29 + rnd() * 4;
      g.save(); g.beginPath(); g.rect(x0, 0, cw, h); g.clip();
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + cw, y0 + dy); g.lineTo(x0 + cw, y0 + dy + st); g.lineTo(x0, y0 + st); g.closePath();
      g.fillStyle = `hsl(${hue},30%,${L + 6}%)`; g.fill();
      g.save(); g.clip();
      for (let j = 0; j < 9; j++) { const t = rnd() * st; g.strokeStyle = rnd() < .7 ? `rgba(92,58,28,${.04 + rnd() * .07})` : `rgba(255,236,206,${.04 + rnd() * .06})`; g.lineWidth = .7 + rnd() * 1.6; g.beginPath(); g.moveTo(x0, y0 + t); g.lineTo(x0 + cw, y0 + dy + t + (rnd() - .5) * 3); g.stroke(); }
      g.restore();
      g.strokeStyle = 'rgba(58,36,16,.5)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + cw, y0 + dy); g.stroke();
      g.restore();
    }
    for (let c = 0; c < nc; c++) { g.fillStyle = 'rgba(58,36,16,.5)'; g.fillRect(c * cw - 1, 0, 2, h); }
  } else if (kind === 'walnut') {      // dark walnut boards, oiled, so the lamps lie on them
    const n = 12, bw = w / n;
    for (let i = 0; i < n; i++) {
      let y = -rnd() * h * .5;
      while (y < h) {
        const len = h * (.3 + rnd() * .3);
        g.fillStyle = `hsl(${22 + rnd() * 5},${28 + rnd() * 8}%,${30 + rnd() * 6}%)`; g.fillRect(i * bw, y, bw, len);
        for (let k = 0; k < 60; k++) { const gx = i * bw + rnd() * bw, a = .04 + rnd() * .08, y0 = y + rnd() * len * .5, l2 = len * (.25 + rnd() * .75); g.strokeStyle = rnd() < .6 ? `rgba(20,10,4,${a})` : `rgba(190,140,96,${a * .7})`; g.lineWidth = .7 + rnd() * 1.6; g.beginPath(); g.moveTo(gx, y0); g.bezierCurveTo(gx + (rnd() - .5) * 9, y0 + l2 * .3, gx + (rnd() - .5) * 9, y0 + l2 * .7, gx + (rnd() - .5) * 5, y0 + l2); g.stroke(); }
        g.fillStyle = 'rgba(10,6,2,.6)'; g.fillRect(i * bw, y + len - 1.5, bw, 2.5); y += len;
      }
      g.fillStyle = 'rgba(10,6,2,.55)'; g.fillRect(i * bw - 1, 0, 2.5, h);
    }
  } else {                              // poured micro-cement: one seamless pale grey surface with slow clouds in it
    g.fillStyle = '#D9D7D2'; g.fillRect(0, 0, w, h);
    mottle(150, ['240,239,235', '176,174,168', '226,222,214'], 60, 240, .13); grainDots(14000, ['120,118,112', '255,255,255'], .1);
  }
}
function lookWall(kind, g, w, h) {
  const rnd = mkRnd(5);
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h);
  if (kind === 'ashlar') {             // big dressed stone blocks with hair-thin joints
    for (let r = 0; r < 2; r++) for (let c = -1; c < 2; c++) { const x = c * w + (r ? w / 2 : 0), y = r * h / 2, v = 244 + rnd() * 10; g.fillStyle = `rgb(${v},${v - 1},${v - 4})`; g.fillRect(x, y, w, h / 2); }
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${i % 2 ? '150,140,124' : '255,255,255'},${.07 * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd()); }
    for (let r = 0; r < 2; r++) { const y = r * h / 2; g.fillStyle = 'rgba(132,120,100,.3)'; g.fillRect(0, y, w, 1.6); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(0, y + 1.6, w, 1.2); const x = r ? w / 2 : 0; g.fillStyle = 'rgba(132,120,100,.26)'; g.fillRect(x, y, 1.6, h / 2); }
  } else if (kind === 'lime') {        // hand-brushed limewash: broad soft strokes, barely there
    for (let i = 0; i < 260; i++) { const x = rnd() * w, y = rnd() * h, rw = 30 + rnd() * 90, rh = 8 + rnd() * 22; g.fillStyle = `rgba(${i % 3 ? '214,202,184' : '255,255,255'},${.03 + rnd() * .04})`; for (let ox = -w; ox <= w; ox += w) for (let oy = -h; oy <= h; oy += h) { g.beginPath(); g.ellipse(x + ox, y + oy, rw, rh, (rnd() - .5) * .5, 0, 7); g.fill(); } }
  } else {                              // smooth fine plaster
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${i % 2 ? '160,154,146' : '255,255,255'},${.045 * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd(), 1 + rnd()); }
  }
}
function lookStone(kind, g, w, h) {
  const rnd = mkRnd(23);
  const dots = (n, list) => { for (let i = 0; i < n; i++) { const d = list[i % list.length], r = d[2] + rnd() * d[3], x = rnd() * w, y = rnd() * h; g.fillStyle = `rgba(${d[0]},${d[1] * (.4 + rnd() * .6)})`; g.beginPath(); g.ellipse(x, y, r * (d[4] || 1), r, rnd() * 3, 0, 7); g.fill(); } };
  if (kind === 'granite') { g.fillStyle = '#C99A8E'; g.fillRect(0, 0, w, h); dots(16000, [['92,60,58', .55, .8, 1.8], ['238,214,204', .6, .9, 2.2], ['40,34,36', .6, .6, 1.3], ['176,120,110', .5, 1.2, 2.6]]); }
  else if (kind === 'basalt') { g.fillStyle = '#26272A'; g.fillRect(0, 0, w, h); dots(9000, [['120,124,132', .35, .5, 1.1], ['8,8,10', .5, .8, 2], ['70,72,78', .3, .6, 1.4]]); }
  else if (kind === 'sandstone') { g.fillStyle = '#DDBE92'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3 + rnd() * 9) { g.fillStyle = `rgba(${rnd() < .5 ? '150,108,62' : '255,236,200'},${.05 + rnd() * .1})`; g.fillRect(0, y, w, 1 + rnd() * 5); } dots(7000, [['140,100,60', .2, .5, 1.1], ['255,240,210', .3, .5, 1.2]]); }
  else if (kind === 'marble') { lookFloor('marble', g, w, h); }
  else { g.fillStyle = '#EFE5D2'; g.fillRect(0, 0, w, h); dots(9000, [['170,150,120', .16, .5, 1.2], ['255,252,244', .4, .6, 1.4], ['196,180,150', .1, 3, 9, 3]]); }
}

// ---------- renderer ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
} catch (e) {
  root.classList.add('nogl'); throw e;
}
let PR = Math.min(devicePixelRatio, 1.5); renderer.setPixelRatio(PR);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = LOOK ? LOOK.exp : 1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;   // the building never moves: shadows are redrawn only now and then, for the people walking
let shadowEvery = touch ? 0 : 3, frameNo = 0, slow = 0, quality = 0;
root.prepend(renderer.domElement);
renderer.domElement.setAttribute('aria-label', T('A 3D walk through the studio'));

const scene = new THREE.Scene();
const BG = new THREE.Color(LOOK ? LOOK.bg : '#AEB4B9');
scene.background = BG;
scene.fog = LOOK ? new THREE.Fog(BG, LOOK.fog[0], LOOK.fog[1]) : new THREE.Fog(BG, 26, 260);
const camera = new THREE.PerspectiveCamera(70, 1, .1, 600);
const EYE = 1.6;

// soft light from everywhere, warmed from below by the wooden floor, and daylight falling through the hall roof
const hemi = LOOK ? new THREE.HemisphereLight(...LOOK.hemi) : new THREE.HemisphereLight('#E6EAEE', '#AFA392', 1.9); scene.add(hemi);
const sun = LOOK ? new THREE.DirectionalLight(LOOK.sun[0], LOOK.sun[1]) : new THREE.DirectionalLight('#FFEAD0', 3.1); sun.castShadow = true; scene.add(sun); scene.add(sun.target);

// ---------- textures drawn in code ----------
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
// oak floor: narrow boards laid down the length of the hall, close in tone, with fine grain and the odd knot
const woodDraw = (g, w, h) => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const n = 12, bw = w / n;
  for (let i = 0; i < n; i++) {
    let y = -rnd() * h * .5;
    while (y < h) {
      const len = h * (.3 + rnd() * .3), L = 67 + rnd() * 4.5, hue = 30 + rnd() * 3;
      g.fillStyle = `hsl(${hue},36%,${L}%)`; g.fillRect(i * bw, y, bw, len);
      const sh = g.createLinearGradient(i * bw, 0, i * bw + bw, 0); sh.addColorStop(0, 'rgba(70,44,20,.10)'); sh.addColorStop(.12, 'rgba(70,44,20,0)'); sh.addColorStop(.9, 'rgba(255,240,215,0)'); sh.addColorStop(1, 'rgba(255,240,215,.08)');
      g.fillStyle = sh; g.fillRect(i * bw, y, bw, len);
      for (let k = 0; k < 70; k++) {  // grain, running along the board
        const gx = i * bw + rnd() * bw, a = .02 + rnd() * .055, y0 = y + rnd() * len * .5, l2 = len * (.25 + rnd() * .75);
        g.strokeStyle = rnd() < .72 ? `rgba(92,58,28,${a})` : `rgba(255,238,210,${a})`; g.lineWidth = .7 + rnd() * 1.8;
        g.beginPath(); g.moveTo(gx, y0); g.bezierCurveTo(gx + (rnd() - .5) * 9, y0 + l2 * .3, gx + (rnd() - .5) * 9, y0 + l2 * .7, gx + (rnd() - .5) * 5, y0 + l2); g.stroke();
      }
      if (rnd() < .22) { const kx = i * bw + bw * (.25 + rnd() * .5), ky = y + len * (.2 + rnd() * .6); for (let r = 9; r > 1; r -= 2) { g.strokeStyle = `rgba(80,48,22,${.09 + (9 - r) * .02})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(kx, ky, r * .7, r * 1.5, 0, 0, 7); g.stroke(); } }
      g.fillStyle = 'rgba(52,32,14,.5)'; g.fillRect(i * bw, y + len - 1.5, bw, 2.5);
      y += len;
    }
    g.fillStyle = 'rgba(52,32,14,.45)'; g.fillRect(i * bw - 1, 0, 2.5, h);
  }
};
const wood = canvasTex(touch ? 1024 : 2048, touch ? 1024 : 2048, LOOK ? (g, w, h) => lookFloor(LOOK.floor.kind, g, w, h) : woodDraw, true);
wood.anisotropy = 8;
const oakTex = LOOK ? canvasTex(1024, 1024, woodDraw, true) : wood;   // the oak of the frames and benches stays oak, whatever the floor is
// the textures of everything else: trowelled plaster, mown grass, gravel, slow water
const speck = (seed, base, dots, n = 9000) => canvasTex(512, 512, (g, w, h) => {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const d = dots[i % dots.length], x = rnd() * w, y = rnd() * h, r = d[2] + rnd() * d[3]; g.fillStyle = `rgba(${d[0]},${d[1] * (.4 + rnd() * .6)})`; g.beginPath(); g.ellipse(x, y, r * (d[4] || 1), r, rnd() * 3, 0, 7); g.fill(); if (x < 8 || y < 8) { g.beginPath(); g.ellipse(x + (x < 8 ? w : 0), y + (y < 8 ? h : 0), r * (d[4] || 1), r, 0, 0, 7); g.fill(); } }
}, true);
const plasterTex = LOOK ? canvasTex(1024, 1024, (g, w, h) => lookWall(LOOK.wall[1], g, w, h), true) : speck(3, '#FBFAF7', [['150,144,134', .05, .5, 1.1], ['255,255,255', .6, .7, 1.6], ['170,164,154', .04, .6, 1.3, 3]], 9000);
const limeTex = speck(21, '#F8F4EC', [['205,196,180', .05, 7, 26, 2.6], ['255,255,255', .55, .7, 1.6], ['150,140,124', .07, .5, 1.2], ['222,214,200', .08, 2, 5, 4]], 8000);
const grassTex = speck(9, '#66744E', [['48,62,36', .35, .8, 2.2], ['128,142,92', .3, .7, 1.8], ['84,100,60', .2, 8, 26]], 12000);
const GK = LOOK ? LOOK.gravel[1] : 1, gravelTex = speck(13, LOOK ? LOOK.gravel[0] : '#CBC4B6', [['120,112,100', .4 * GK, .8, 1.8], ['238,234,226', .5 * GK, .8, 1.8], ['160,152,140', .3 * GK, 1.5, 3]], 12000);
const waterTex = speck(17, '#61747D', [['214,224,230', .16, .5, 1, 18], ['40,56,66', .2, .6, 1.2, 22], ['96,116,126', .2, 6, 14, 4]], 5000);
// lets one texture run across every wall at the same size, whatever the shape of the wall, by placing it in the world rather than on the surface
function worldTex(mat, tex, scale) {
  mat.map = tex;
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = mat3(modelMatrix) * normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <map_fragment>', `vec3 wn = abs(normalize(vWN)); vec2 wuv = wn.y > .6 ? vWP.xz : (wn.x > .6 ? vWP.zy : vWP.xy); diffuseColor *= texture2D(map, wuv * ${scale.toFixed(3)});`);
  };
  return mat;
}
// real stone (Limestone morning): colour, height and roughness drawn as surfaces by studio/make_pbr.py, laid on in world space like worldTex,
// so the light catches every joint and pore. The height gives depth through a bump that follows the same world mapping.
const REAL = LOOK_N === 1;
const TU = window.STUDIO_TUNE || {}, TUNE_M = {};   // the design editor (an artifact for Ayman) passes layout numbers here; the live site leaves it empty
if (REAL) { const R = LOOK.real; hemi.intensity = R.hemi; hemi.color.set(R.sky); hemi.groundColor.set(R.ground); sun.intensity = R.sun; sun.color.set(R.sunC); renderer.toneMappingExposure = R.exp; }   // stone that is lit for real needs less made-up fill light
const pbrTex = (f, srgb) => { const t = new THREE.TextureLoader().load('img/museum/pbr/' + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const wallC = REAL ? pbrTex('wall-c.webp', true) : null, wallHR = REAL ? pbrTex('wall-hr.webp') : null;
function stoneMat(color, scale, opts = {}) {
  const o2 = Object.assign({}, opts); delete o2.bump; if (!opts.bump) o2.bumpMap = null;   // smooth plaster: no bump (an 8-bit height map shows as stripes)
  const mat = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 1, metalness: 0, map: wallC, bumpMap: wallHR, bumpScale: 1, roughnessMap: wallHR }, o2));
  const k = scale.toFixed(3), b = (opts.bump || 0).toFixed(3);
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = mat3(modelMatrix) * normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; vec2 gWUV;')
      .replace('#include <map_fragment>', `vec3 wn = abs(normalize(vWN)); gWUV = (wn.y > .6 ? vWP.xz : (wn.x > .6 ? vWP.zy : vWP.xy)) * ${k}; diffuseColor *= texture2D(map, gWUV);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * texture2D(roughnessMap, gWUV).g;')
      .replace('#include <bumpmap_pars_fragment>', `#include <bumpmap_pars_fragment>
        #ifdef USE_BUMPMAP
        vec2 dHdxyW() { vec2 dx = dFdx(gWUV), dy = dFdy(gWUV); float H = texture2D(bumpMap, gWUV).r; return ${b} * vec2(texture2D(bumpMap, gWUV + dx).r - H, texture2D(bumpMap, gWUV + dy).r - H); }
        #endif`)
      .replace('perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection )', 'perturbNormalArb( - vViewPosition, normal, dHdxyW(), faceDirection )');
  };
  return mat;
}
// soft shade that sits where a wall meets the floor, and behind a hanging work
const edgeTex = canvasTex(8, 64, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(52,46,40,.42)'); l.addColorStop(1, 'rgba(70,64,56,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
const dropTex = canvasTex(256, 256, (g, w, h) => { g.shadowColor = 'rgba(50,44,36,.5)'; g.shadowBlur = 34; g.fillStyle = 'rgba(50,44,36,.5)'; g.fillRect(52, 52, w - 104, h - 104); });
// the wash a picture light throws on the wall: narrow at the lamp, widest around the painting
const poolTex = canvasTex(256, 256, (g, w, h) => {
  for (let i = 0; i < 14; i++) {
    const k = i / 13, sp = 118 - k * 70;
    const l = g.createLinearGradient(0, 0, 0, h * .62); l.addColorStop(0, `rgba(255,246,228,${.05 + k * .03})`); l.addColorStop(.55, `rgba(255,246,228,${.035 + k * .02})`); l.addColorStop(1, 'rgba(255,246,228,0)');
    g.fillStyle = l;
    g.beginPath(); g.moveTo(w / 2 - 6, -4); g.lineTo(w / 2 + 6, -4); g.lineTo(w / 2 + sp * 1.24, h * .62); g.lineTo(w / 2 - sp * 1.24, h * .62); g.closePath(); g.fill();
  }
  g.save(); g.translate(w / 2, h * .56); g.scale(1, .86);
  const r = g.createRadialGradient(0, 0, 8, 0, 0, 126); r.addColorStop(0, 'rgba(255,246,228,.95)'); r.addColorStop(.55, 'rgba(255,246,228,.6)'); r.addColorStop(1, 'rgba(255,246,228,0)');
  g.fillStyle = r; g.fillRect(-128, -150, 256, 300); g.restore();
  const f = g.createLinearGradient(0, h * .8, 0, h); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = f; g.fillRect(0, h * .8, w, h * .2);
});
const blobTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(30,22,14,.72)'); r.addColorStop(1, 'rgba(40,30,20,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
const glowTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, 'rgba(255,240,212,.8)'); r.addColorStop(1, 'rgba(255,240,212,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
// an overcast sky: a grey sheet with heavier and lighter cloud drifting through it
const skyTex = canvasTex(2048, 1024, (g, w, h) => {
  let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const l = g.createLinearGradient(0, 0, 0, h * .55); const SK = LOOK ? LOOK.sky : ['#77808A', '#A2A9B0', '#C3C7CA'], CL = LOOK ? LOOK.cloud : ['70,78,88', '226,229,232', 1, 520];
  l.addColorStop(0, SK[0]); l.addColorStop(.6, SK[1]); l.addColorStop(1, SK[2]); g.fillStyle = l; g.fillRect(0, 0, w, h);
  if (LOOK && LOOK.stars) for (let i = 0; i < LOOK.stars; i++) { const y = rnd() * h * .42; g.fillStyle = `rgba(255,250,236,${(.25 + rnd() * .6) * (1 - y / (h * .46))})`; g.fillRect(rnd() * w, y, 1 + rnd() * 1.2, 1 + rnd() * 1.2); }
  for (let i = 0; i < CL[3]; i++) {
    const y = rnd() * rnd() * h * .52 + rnd() * 20, x = rnd() * w, r = 40 + rnd() * 150 * (.35 + y / (h * .5)), dark = rnd() < .55;
    const c = dark ? CL[0] : CL[1], a = (dark ? .1 + rnd() * .12 : .08 + rnd() * .12) * CL[2];
    [0, -w, w].forEach(o => { const q = g.createRadialGradient(x + o, y, 0, x + o, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.save(); g.translate(0, y); g.scale(1, .42); g.translate(0, -y); g.fillRect(x + o - r, y - r, r * 2, r * 2); g.restore(); });
  }
});
// the far bank of the river: the low roofs, domes and towers of the old city, lost in haze
const cityTex = canvasTex(2048, 256, (g, w, h) => {
  let s = 31; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  [['#8C949A', 150, 1], ['#7A838A', 120, .8]].forEach(([c, top, k]) => {
    g.fillStyle = c; let x = 0;
    while (x < w) {
      const bw = 14 + rnd() * 46, bh = (18 + rnd() * 62) * k, t = rnd();
      g.fillRect(x, h - bh, bw + 1, bh);
      if (t < .1) { g.beginPath(); g.arc(x + bw / 2, h - bh, bw * .42, Math.PI, 0); g.fill(); }
      else if (t < .2) { const tw = 5 + rnd() * 3, th = bh + 40 + rnd() * 50; g.fillRect(x + bw / 2 - tw / 2, h - th, tw, th); g.fillRect(x + bw / 2 - tw, h - th * .78, tw * 2, 3); g.beginPath(); g.moveTo(x + bw / 2 - tw / 2, h - th); g.lineTo(x + bw / 2, h - th - 12); g.lineTo(x + bw / 2 + tw / 2, h - th); g.fill(); }
      else if (t < .3) { const px = x + bw / 2, ph = bh + 18 + rnd() * 26; g.fillRect(px - 1, h - ph, 2, ph); for (let a = 0; a < 7; a++) { g.beginPath(); g.ellipse(px + Math.cos(a) * 9, h - ph + Math.abs(Math.sin(a)) * 5, 10, 2.4, a * .9, 0, 7); g.fill(); } }
      x += bw + (rnd() < .2 ? rnd() * 20 : 0);
    }
  });
}, true);
// the far wall carries a quiet field of triangles, like cut stone
const triTex = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#F6F4EF'; g.fillRect(0, 0, w, h);
  const n = 8, a = w / n, hh = h / n;
  for (let r = 0; r < n; r++) for (let c = -1; c < n * 2; c++) {
    const up = (c + r) % 2 === 0, x = c * a / 2, y = r * hh;
    g.beginPath();
    if (up) { g.moveTo(x, y + hh); g.lineTo(x + a / 2, y); g.lineTo(x + a, y + hh); } else { g.moveTo(x, y); g.lineTo(x + a, y); g.lineTo(x + a / 2, y + hh); }
    g.closePath(); g.fillStyle = `rgba(${up ? '255,255,255' : '120,112,100'},${up ? .5 : .03 + ((c * 7 + r * 13) % 5) * .008})`; g.fill();
    g.strokeStyle = 'rgba(120,112,100,.07)'; g.lineWidth = 1.5; g.stroke();
  }
}, true);

// ---------- the building ----------
const works = [], clickables = [];
const CATS = { egypt: T('Ancient Egypt'), people: T('People'), places: T('Places'), flowers: T('Flowers'), animals: T('Animals'), dreams: T('Dreams'), stories: T('Stories') };
let floorMesh, COLL = [], spawn, logoTick = null, juke = null, wearAt = null, wear = null;
const PACK = window.STUDIO_PACK || null;
const WHITE = REAL ? stoneMat(LOOK.wall[0], .42) : worldTex(new THREE.MeshLambertMaterial({ color: (LOOK ? LOOK.wall[0] : '#FFFDF9') }), plasterTex, .42);
const SOFFIT = worldTex(new THREE.MeshLambertMaterial({ color: '#FFFFFF' }), plasterTex, .42);
const WALL2 = REAL ? stoneMat(LOOK.wall[0], .42, { side: THREE.DoubleSide }) : worldTex(new THREE.MeshLambertMaterial({ color: (LOOK ? LOOK.wall[0] : '#FFFDF9'), side: THREE.DoubleSide }), plasterTex, .42);
const PEBBLE = new THREE.MeshStandardMaterial({ color: '#F3F0EA', roughness: .28 });
const GLASS = new THREE.MeshBasicMaterial({ color: '#DCE8EE', transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide });
const OAK = new THREE.MeshLambertMaterial({ color: '#B88D5E' }), DARK = new THREE.MeshLambertMaterial({ color: '#2B2A28' });
const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false });
const npcs = [];
const LIGHT = new THREE.MeshBasicMaterial({ color: '#FFFFFF', fog: false });
const edgeMat = new THREE.MeshBasicMaterial({ map: edgeTex, transparent: true, depthWrite: false });

function box(x0, x1, y0, y1, z0, z1, mat = WHITE, solid = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); scene.add(m);
  m.castShadow = m.receiveShadow = true;
  if (solid && y0 < 1.5) solidRect(x0, z0, x1, z1);
  return m;
}
function solidRect(x0, z0, x1, z1) {
  const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(z0, z1), d = Math.max(z0, z1);
  COLL.push([a, c, b, c], [b, c, b, d], [b, d, a, d], [a, d, a, c]);
}
// a soft dark patch on the floor under something that stands on it
function blob(x, z, w, d, parent = scene, o = .8) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), blobMat.clone()); m.material.opacity = o;
  m.rotation.x = -Math.PI / 2; m.position.set(x, .012, z); m.renderOrder = 1; parent.add(m); return m;
}
// shade on the floor along the foot of a wall: from (x0,z0) to (x1,z1), spreading towards (nx,nz)
function foot(x0, z0, x1, z1, nx, nz, d = 1.1) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, .006, z0, x1, .006, z1, x1 + nx * d, .006, z1 + nz * d, x0 + nx * d, .006, z0 + nz * d], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const m = new THREE.Mesh(g, edgeMat); m.material.side = THREE.DoubleSide; m.renderOrder = 1; scene.add(m);
}
// move a shape drawn flat into its place in the building
function place(geo, f, mat, shadow = true) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, v[0], v[1], v[2]); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = shadow; scene.add(m); return m;
}
// a wall that runs along z, cut in one sweep by doorways that swell and close like a pod, and by tall round-ended windows
function curvedWall(xin, xout, zA, zB, H, ops, dh) {
  const sh = new THREE.Shape(), x0 = Math.min(xin, xout), t = Math.abs(xout - xin), xm = (xin + xout) / 2;
  let z = zA; sh.moveTo(zA, 0);
  ops.filter(o => !o.win).sort((p, q) => q.c - p.c).forEach(o => {
    const c = o.c, hw = o.w / 2, a = c + hw, b = c - hw, oh = o.h || dh;
    solidRect(xin, z, xout, a);
    const DS = TU.doorShape || 'pod', sp = Math.max(0, oh - hw);
    sh.lineTo(a, 0);
    if (DS === 'arch') { sh.lineTo(a, sp); sh.absarc(c, sp, hw, 0, Math.PI, false); sh.lineTo(b, 0); }                     // round arch on straight sides
    else if (DS === 'rect') { sh.lineTo(a, oh); sh.lineTo(b, oh); sh.lineTo(b, 0); }                                          // plain tall opening
    else if (DS === 'pointed') { const sp2 = Math.max(0, oh - hw * 1.25); sh.lineTo(a, sp2); sh.quadraticCurveTo(a, sp2 + (oh - sp2) * .62, c, oh); sh.quadraticCurveTo(b, sp2 + (oh - sp2) * .62, b, sp2); sh.lineTo(b, 0); }   // pointed arch
    else { sh.bezierCurveTo(a + .6, oh * .6, c + hw * .66, oh, c, oh); sh.bezierCurveTo(c - hw * .66, oh, b - .6, oh * .6, b, 0); }   // the pod (as built)
    z = b;
  });
  solidRect(xin, z, xout, zB);
  sh.lineTo(zB, 0); sh.lineTo(zB, H); sh.lineTo(zA, H); sh.closePath();
  ops.filter(o => o.win).forEach(o => {
    const c = o.c, r = o.w / 2, [y0, y1] = o.win, WS = TU.winShape || 'capsule', path = () => { const q = new THREE.Path();
      if (WS === 'rect') { q.moveTo(c - r, y0); q.lineTo(c - r, y1); q.lineTo(c + r, y1); q.lineTo(c + r, y0); q.lineTo(c - r, y0); }
      else if (WS === 'arch') { q.moveTo(c - r, y0); q.lineTo(c - r, y1 - r); q.absarc(c, y1 - r, r, Math.PI, 0, true); q.lineTo(c + r, y0); q.lineTo(c - r, y0); }
      else if (WS === 'circle') { const R2 = Math.min(r * 1.25, (y1 - y0) / 2), yc = y1 - R2; q.absarc(c, yc, R2, 0, Math.PI * 2, false); }
      else if (WS === 'pointed') { const s2 = y1 - r * 1.3; q.moveTo(c - r, y0); q.lineTo(c - r, s2); q.quadraticCurveTo(c - r, s2 + r * .8, c, y1); q.quadraticCurveTo(c + r, s2 + r * .8, c + r, s2); q.lineTo(c + r, y0); q.lineTo(c - r, y0); }
      else { q.moveTo(c - r, y0 + r); q.lineTo(c - r, y1 - r); q.absarc(c, y1 - r, r, Math.PI, 0, true); q.lineTo(c + r, y0 + r); q.absarc(c, y0 + r, r, 0, Math.PI, true); }
      return q; };
    sh.holes.push(path());
    const gs = new THREE.Shape(path().getPoints(20));
    place(new THREE.ShapeGeometry(gs, 20), (u, v) => [xm, v, u], GLASS, false);
  });
  place(new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 28 }), (u, v, w) => [x0 + w, v, u], WALL2);
}
// a wall bent round part of a circle: centre (cx, cz), from angle a0 to a1, measured from +z towards +x
function arcWall(cx, cz, r, a0, a1, H, mat, ur = 1, vr = 1, solid = true) {
  const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) * 14)), P = [], U = [], I = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n, x = cx + r * Math.sin(a), z = cz + r * Math.cos(a);
    P.push(x, 0, z, x, H, z); U.push(i / n * ur, 0, i / n * ur, vr);
    if (i) { const k = i * 2; I.push(k - 2, k, k - 1, k - 1, k, k + 1); if (solid) { const b = a0 + (a1 - a0) * (i - 1) / n; COLL.push([cx + r * Math.sin(b), cz + r * Math.cos(b), x, z]); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
}

// ---------- outside: a wide garden on the bank of the Nile, old Cairo across the water, under cloud ----------
function garden(S, X1, zc) {
  const N = S.nave, L = N.len, W = N.w;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
  dome.position.set(0, -20, zc); dome.renderOrder = -2; scene.add(dome);
  const flat = (w, d, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m); return m; };
  grassTex.repeat.set(160, 160); gravelTex.repeat.set(2, 24); waterTex.repeat.set(10, 60);
  flat(1100, 1100, 0, -.06, zc, new THREE.MeshLambertMaterial({ map: grassTex }));                 // lawn
  flat(190, 1100, 62 + 95, -.04, zc, new THREE.MeshStandardMaterial({ map: waterTex, roughness: .22, metalness: .15 }));  // the river
  const gv = REAL ? stoneMat('#FFFFFF', 1 / 2.4, { map: pbrTex('floor-c.webp', true), bump: .3, roughness: 1 }) : new THREE.MeshLambertMaterial({ map: gravelTex }), gv2 = new THREE.MeshLambertMaterial({ map: gravelTex.clone() }); gv2.map.repeat.set(1.2, 360); gv2.map.needsUpdate = true;   // outside, the same stone as inside TUNE_M.path = gv;
  flat(6, 70, 0, -.03, N.lobby + 36, gv);           // the path to the door
  flat(3.5, 1100, 58, -.03, zc, gv2);               // the walk along the water
  cityTex.repeat.set(3, 1);
  const city = new THREE.Mesh(new THREE.PlaneGeometry(1100, 46), new THREE.MeshBasicMaterial({ map: cityTex, transparent: true, fog: false, opacity: .85, color: LOOK && LOOK.city || '#FFFFFF' }));
  city.rotation.y = -Math.PI / 2; city.position.set(256, 21, zc); scene.add(city);
  // palms and round trees, scattered, thick along the water
  let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const spots = [];
  for (let z = zc - 260; z < zc + 260; z += 7 + rnd() * 6) spots.push([54 + rnd() * 2.5, z, 0]);
  let guard = 0;
  while (spots.length < 230 && guard++ < 4000) {
    const x = -190 + rnd() * 240, z = zc - 200 + rnd() * 400;
    if (Math.abs(x) < X1 + 6 && z < N.lobby + 4 && z > -L - 16) continue;   // nothing grows inside the building, nor in the round end wall behind the eye, however long the hall gets
    if (Math.abs(x) < 5 && z > 0) continue;
    if (Math.abs(x) < 18 && z > 6 && z < 42) continue;              // the walled garden of the marks
    spots.push([x, z, rnd() < .45 ? 0 : 1]);
  }
  const trunkM = new THREE.MeshLambertMaterial({ color: '#7B6248' }), palmM = new THREE.MeshLambertMaterial({ color: '#5C7046', flatShading: true, side: THREE.DoubleSide }), leafM = new THREE.MeshLambertMaterial({ color: '#566B45', flatShading: true });
  const nP = spots.filter(p => !p[2]).length, nR = spots.length - nP;
  const tg = new THREE.CylinderGeometry(.14, .24, 1, 6).translate(0, .5, 0);
  const pt = new THREE.InstancedMesh(tg, trunkM, nP), pc = new THREE.InstancedMesh(new THREE.ConeGeometry(3, 1.5, 9, 1, true), palmM, nP);
  const rt = new THREE.InstancedMesh(tg, trunkM, nR), rc = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), leafM, nR), D = new THREE.Object3D();
  let a = 0, b = 0;
  spots.forEach(([x, z, k]) => {
    D.rotation.set(0, rnd() * 6, 0);
    if (!k) {
      const h = 6.5 + rnd() * 4.5;
      D.position.set(x, 0, z); D.scale.set(1, h, 1); D.updateMatrix(); pt.setMatrixAt(a, D.matrix);
      D.position.y = h + .3; D.scale.set(1, 1, 1); D.updateMatrix(); pc.setMatrixAt(a++, D.matrix);
    } else {
      const r = 2 + rnd() * 1.7, h = 1.6 + rnd() * 1.4;
      D.position.set(x, 0, z); D.scale.set(1.4, h + .6, 1.4); D.updateMatrix(); rt.setMatrixAt(b, D.matrix);
      D.position.y = h + r * .8; D.scale.set(r, r * .85, r); D.updateMatrix(); rc.setMatrixAt(b++, D.matrix);
    }
  });
  scene.add(pt, pc, rt, rc);
}

async function build() {
  const S = await (await fetch('studio/scene.json')).json();
  if (TU.naveH) S.nave.h = TU.naveH;
  if (TU.roomH) { S.room.h = TU.roomH; S.rooms.forEach(r => { if (r.kind !== 'wear' && r.h) r.h = TU.roomH; }); }
  { // Ayman (13 Dec): 14 m deep galleries, the works keep their order and spread out; the design editor can also set each gallery's own depth and height, and the hall's width
    const d0 = S.room.d, RDP = TU.roomD || d0, W0 = S.nave.w + S.nave.t, RO = TU.rooms || {};
    const base = S.rooms.map(r => r.d || d0), tgt = S.rooms.map((r, i) => (RO[i] && RO[i].d) || r.d || RDP);
    S.works.forEach(w => { const i = w.room, b = base[i], t = tgt[i]; if (b == null || b === t) return; const o = Math.abs(w.x) - W0; w.x = Math.sign(w.x) * (W0 + (o < b - .3 ? o * t / b : o + t - b)); });
    S.rooms.forEach((r, i) => { r.d = tgt[i]; if (RO[i] && RO[i].h) r.h = RO[i].h; });
    S.room.d = RDP;
    const NW = TU.naveW || 9;   // Ayman (13 Dec): hall half-width 9, galleries 17 m deep
    if (NW !== S.nave.w) { const dW = NW - S.nave.w; S.works.forEach(w => { w.x += Math.sign(w.x) * dW; }); S.nave.w = NW; }
  }
  TUNE_M.S = S;
  try { await Promise.all([document.fonts.load('500 46px "Playfair Display"'), document.fonts.load('500 26px Inter'), document.fonts.load('500 40px Alexandria')]); } catch (e) {}
  const N = S.nave, RM = S.room, W = N.w, T = N.t, L = N.len, X1 = W + T + RM.d, XM = W + T + Math.max(RM.d, ...S.rooms.map(r => r.d || 0));   // XM: as far out as the deepest gallery goes
  WHITE.side = THREE.FrontSide;

  // floor: oak boards under everything
  const fw = (XM + 2) * 2, fl = L + N.lobby + 4, zc = (N.lobby - L) / 2;
  const fg = new THREE.PlaneGeometry(fw, fl), FT = LOOK ? LOOK.floor.tile : [2.2, 5.2]; wood.repeat.set(fw / FT[0], fl / FT[1]);
  floorMesh = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: wood, roughness: LOOK ? LOOK.floor.rough : .5, metalness: 0 }));
  if (REAL) { const fm = floorMesh.material, rp = [fw / FT[0], fl / FT[1]]; fm.map = pbrTex('floor-c.webp', true); fm.normalMap = pbrTex('floor-n.webp'); fm.roughnessMap = pbrTex('floor-r.webp'); fm.roughness = LOOK.real.floorRough; fm.normalScale.set(LOOK.real.floorN, LOOK.real.floorN); [fm.map, fm.normalMap, fm.roughnessMap].forEach(t => t.repeat.set(...rp)); }   // honed limestone with real joints and a soft sheen
  if (LOOK && LOOK.floor.env) { skyTex.mapping = THREE.EquirectangularReflectionMapping; floorMesh.material.envMap = skyTex; floorMesh.material.envMapIntensity = LOOK.floor.env; }   // a polished floor carries a faint sheen of the sky
  TUNE_M.floor = floorMesh.material; TUNE_M.wall = WHITE; TUNE_M.wall2 = WALL2;
  floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.set(0, 0, zc); floorMesh.receiveShadow = true; scene.add(floorMesh);

  // daylight comes down through the hall roof at a slant; one shadow map covers the whole building
  if (REAL) { const R = LOOK.real, d = Math.hypot(LOOK.sun[2] * 34, LOOK.sun[4], LOOK.sun[3] * 34), el = R.sunEl * Math.PI / 180, az = R.sunAz * Math.PI / 180; sun.position.set(d * Math.cos(el) * Math.sin(az), d * Math.sin(el), zc + d * Math.cos(el) * Math.cos(az)); }   // Ayman set the sun in the design editor (13 Dec)
  else if (LOOK) sun.position.set(LOOK.sun[2] * 34, LOOK.sun[4], zc + LOOK.sun[3] * 34); else sun.position.set(.52 * 34, 34, zc + .5 * 34); sun.target.position.set(0, 0, zc);
  const sc = sun.shadow.camera; sc.up.set(0, 0, -1);
  sc.left = -(XM + 10); sc.right = XM + 10; sc.top = fl / 2 + 6; sc.bottom = -(fl / 2 + 40); sc.near = 4; sc.far = 70; if (REAL) { sc.far = 200; sc.left *= 1.3; sc.right *= 1.3; sc.top *= 1.15; sc.bottom *= 1.15; } sc.updateProjectionMatrix();
  sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 2048 : 4096); sun.shadow.bias = -.0006; sun.shadow.normalBias = REAL ? .06 : .035;

  garden(S, XM, zc);

  // the great hall: two long walls with leaning doorways into the galleries and tall windows between them, and the end wall
  [-1, 1].forEach(s => {
    const rs = S.rooms.filter(r => r.s === s).sort((p, q) => q.z0 - p.z0);
    const ops = rs.map(r => r.kind === 'wear' ? { c: r.z0 - (r.l || RM.l) / 2, w: TU.wearW || 8, h: TU.wearH || 7, wear: true } : { c: r.z0 - (r.l || RM.l) / 2, w: TU.doorW || 8, h: TU.doorH || 7 });   // the clothing gallery has a bigger door
    (window.STUDIO_DOORS = window.STUDIO_DOORS || []).push(...ops.map(o => ({ s, c: o.c, w: o.w })));
    let z = -.5;                                                           // windows wherever the wall has the garden behind it
    rs.concat([{ z0: -L - T + .4 }]).forEach(r => {
      const a = z, b = r.z0 + T, len = a - b - 1.2, n = len > 7 ? 2 : 1, ww = Math.min(3.2, len / n - (n - 1) * .5);
      if (ww > .9) for (let i = 0; i < n; i++) ops.push({ c: a - .6 - len * (i + .5) / n, w: ww, win: [.45, TU.winTop || 8] });
      z = r.z0 - (r.l || RM.l) - T;
    });
    curvedWall(s * W, s * (W + T), N.lobby, -L, N.h, ops, 5.35);
    // over the clothing door, in big letters on the hall wall: CLOTHING SHOPPING
    ops.filter(o => o.wear).forEach(o => {
      const tx = window.T('Clothing shopping').toUpperCase(), sign = canvasTex(2048, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h); g.fillStyle = '#1C1C1C'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = /[\u0600-\u06FF]/.test(tx) ? '600 150px Alexandria, Arial, sans-serif' : '500 132px Inter, Arial, sans-serif';
        if ('letterSpacing' in g) g.letterSpacing = /[\u0600-\u06FF]/.test(tx) ? '0px' : '34px';
        g.fillText(tx, w / 2, h * .46, w - 60); g.fillStyle = '#E9B10C'; g.fillRect(w / 2 - 120, h * .86, 240, 10);   // a short gold line under the words
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.125), new THREE.MeshBasicMaterial({ map: sign, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      m.position.set(s * (W - .012), o.h + 1.05, o.c); m.rotation.y = -s * Math.PI / 2; m.renderOrder = 2; scene.add(m);
    });
    // the shade along the foot of the wall stops at each doorway, so no dark band lies across the way in (Ayman)
    let fz = N.lobby; ops.filter(o => !o.win).sort((p, q) => q.c - p.c).forEach(o => { const hw = o.w / 2 + .1; if (fz > o.c + hw) foot(s * W, fz, s * W, o.c + hw, -s, 0); fz = o.c - hw; }); foot(s * W, fz, s * W, -L, -s, 0);
  });
  // the far wall bends away from you in one long curve
  const AR = 9, ad = Math.sqrt(AR * AR - W * W), aa = Math.asin(W / AR);
  triTex.repeat.set(1, 1);
  arcWall(0, -L + ad, AR, Math.PI - aa, Math.PI + aa, N.h, new THREE.MeshLambertMaterial({ map: triTex, side: THREE.DoubleSide }), 2.3, 1.8);
  box(-W - T, -W, 0, N.h, -L - T, -L, WHITE, false); box(W, W + T, 0, N.h, -L - T, -L, WHITE, false);
  // the way in is open to the sky: no front wall, no arch, no glass. The hall walls simply stop, and two plain white obelisks with gilded tips stand at the way in
  const ez = N.lobby;
  box(-W - T, -W, 0, N.h, ez, ez + T); box(W, W + T, 0, N.h, ez, ez + T);
  {
    const OB = LOOK && LOOK.obelisk, obTex = OB && canvasTex(1024, 1024, (g, w, h) => lookStone(OB, g, w, h), true), polished = OB === 'marble' || OB === 'basalt' || OB === 'granite';
    const stone = OB ? worldTex(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: polished ? .3 : .85, metalness: 0, emissive: '#000000', emissiveIntensity: 0 }), obTex, OB === 'marble' ? .22 : .5) : worldTex(new THREE.MeshLambertMaterial({ color: '#FFFDF9', emissive: '#FFF3DC', emissiveIntensity: .2 }), plasterTex, .42), gold = new THREE.MeshStandardMaterial({ color: '#F2B705', roughness: .38, metalness: .35 });
    const q = Math.PI / 4, r2 = Math.SQRT2 / 2, OH = 15, y0 = 1.3, HB = .8, HT = .5, hwAt = y => HB - (HB - HT) * (y - y0) / OH, lean = Math.atan((HB - HT) / OH);
    [-1, 1].forEach(sd => {
      const x = sd * (W - 1.7), z = ez + T + 2.4, G = new THREE.Group(); G.position.set(x, 0, z);   // just inside the hall line, clear of the white arms
      const part = (g, m, y) => { const o = new THREE.Mesh(g, m); o.rotation.y = q; o.position.y = y; o.castShadow = o.receiveShadow = true; G.add(o); };
      part(new THREE.CylinderGeometry(2.4 * r2, 2.5 * r2, .8, 4), stone, .4);                  // plinth
      part(new THREE.CylinderGeometry(1.8 * r2, 1.9 * r2, .5, 4), stone, 1.05);                // foot
      part(new THREE.CylinderGeometry(HT * 2 * r2, HB * 2 * r2, OH, 4), stone, y0 + OH / 2);   // the tapering shaft
      part(new THREE.CylinderGeometry(0, HT * 2 * r2, 1.5, 4), gold, y0 + OH + .75);           // the gilded tip
      scene.add(G); solidRect(x - 1.25, z - 1.25, x + 1.25, z + 1.25); blob(x, z, 3.6, 3.6);
    });
  }
  // hall roof: open to the sky between deep white ribs; each rib is an arch, and the arches rise and fall in a slow wave down the hall
  const ribM = REAL ? stoneMat(LOOK.real.rib, .42) : worldTex(new THREE.MeshLambertMaterial({ color: '#F4F1EA' }), plasterTex, .42);
  const RG = TU.ribGap || 2.5, RD = TU.ribDrop ?? .8, RWV = TU.ribWave ?? .95;
  const ROOF = TU.roof || 'glass';   // Ayman (13 Dec): glass laid over the ribs
  if (ROOF === 'ribs' || ROOF === 'glass') for (let i = 0, n = Math.floor(L / RG); i < n; i++) {
    const z = -.8 - i * RG, sh = new THREE.Shape(), top = N.h + .25, K = 36;
    sh.moveTo(-W, top);
    for (let k = 0; k <= K; k++) { const x = -W + 2 * W * k / K, u = x / W; sh.lineTo(x, N.h - RD * (.95 + 1.75 * Math.pow(Math.abs(u), 2.2) + RWV * Math.sin(z * .19 + u * 1.7))); }
    sh.lineTo(W, top); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: TU.ribDepth || .3, bevelEnabled: false }); g.translate(0, 0, z - (TU.ribDepth || .3) / 2);
    const m = new THREE.Mesh(g, ribM); m.castShadow = m.receiveShadow = true; scene.add(m);
  }
  TUNE_M.rib = ribM;
  if (ROOF === 'vault') {                                                  // one closed barrel vault, the ribs' curve run the whole length
    const sh = new THREE.Shape(), top = N.h + .5, K = 40; sh.moveTo(-W - T, top);
    for (let k = 0; k <= K; k++) { const x = -W + 2 * W * k / K, u = x / W; sh.lineTo(x, N.h - RD * (.95 + 1.75 * Math.pow(Math.abs(u), 2.2))); }
    sh.lineTo(W + T, top); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: L + T, bevelEnabled: false }); g.translate(0, 0, -L - T);
    const m = new THREE.Mesh(g, ribM); m.castShadow = m.receiveShadow = true; scene.add(m);
  }
  (TU.walls || []).forEach(q => {                                          // walls Ayman draws on the plan in the design editor
    const [x1, z1] = q.a, [x2, z2] = q.b, len = Math.hypot(x2 - x1, z2 - z1), h = q.h || 6, t = q.t || .4; if (len < .2) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, h, t), WHITE); m.position.set((x1 + x2) / 2, h / 2, (z1 + z2) / 2); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    m.castShadow = m.receiveShadow = true; scene.add(m); COLL.push([x1, z1, x2, z2]);
  });
  if (ROOF === 'glass') { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * W + 2 * T, L), GLASS); m.rotation.x = -Math.PI / 2; m.position.set(0, N.h + .27, -L / 2); scene.add(m); }   // glass laid over the ribs
  if (ROOF === 'flat') { const sw = Math.min(1.6, W * .35); [-1, 1].forEach(s => box(s * sw, s * (W + T), N.h, N.h + .45, -.3, -L, ribM, false)); }   // a flat roof with one long slot of sky down the middle
  if (TU.columns && TU.columns !== 'none') {                               // a row of columns along each hall wall, between the openings
    const gap = TU.colGap || 5, cr = .32, ch = N.h - (ROOF === 'ribs' || ROOF === 'glass' || ROOF === 'vault' ? RD * 2.6 : 0);
    const cg = TU.columns === 'square' ? new THREE.BoxGeometry(cr * 2, ch, cr * 2) : new THREE.CylinderGeometry(cr, cr * 1.08, ch, 28);
    [-1, 1].forEach(s => { for (let z = -2; z > -L + 1; z -= gap) {
      if (window.STUDIO_DOORS && window.STUDIO_DOORS.some(o => o.s === s && Math.abs(z - o.c) < o.w / 2 + .6)) continue;
      const m = new THREE.Mesh(cg, ribM); m.position.set(s * (W - cr - .25), ch / 2, z); m.castShadow = m.receiveShadow = true; scene.add(m);
      solidRect(s * (W - .25 - 2 * cr), z - cr, s * (W - .25), z + cr);
    } });
  }

  // the galleries: closed rooms, lit from a ceiling panel and by a lamp on every painting
  S.rooms.forEach(r => {
    const s = r.s, rl = r.l || RM.l, rd = r.d || RM.d, rh = r.h || RM.h, xa = s * (W + T), xb = s * (W + T + rd), za = r.z0, zb = r.z0 - rl, xm = (xa + xb) / 2, zm = (za + zb) / 2;
    box(xb, xb + s * T, 0, rh, za + T, zb - T);                         // back wall
    box(xa, xb, 0, rh, za, za + T); box(xa, xb, 0, rh, zb - T, zb);   // side walls
    foot(xb, za, xb, zb, -s, 0); foot(xa, za, xb, za, 0, -1); foot(xa, zb, xb, zb, 0, 1); { const c = za - rl / 2, hw = r.kind === 'wear' ? (TU.wearW || 8) / 2 + .1 : (TU.doorW || 8) / 2 + .1; foot(xa, za, xa, c + hw, s, 0, .8); foot(xa, c - hw, xa, zb, s, 0, .8); }
    // the roof, with an oval skylight cut in it
    const rs = new THREE.Shape(); rs.moveTo(xa, zb - T); rs.lineTo(xb + s * T, zb - T); rs.lineTo(xb + s * T, za + T); rs.lineTo(xa, za + T); rs.closePath();
    const ov = new THREE.Path(); ov.absellipse(xm, zm, 1.75 * rd / RM.d, 3.7 * rl / RM.l, 0, Math.PI * 2, true); rs.holes.push(ov);
    place(new THREE.ExtrudeGeometry(rs, { depth: .3, bevelEnabled: false, curveSegments: 40 }), (u, v, w) => [u, rh + w, v], WALL2);
    // the two far corners are rounded off
    const fr = .62, q = Math.PI / 2;
    arcWall(xb - s * fr, za - fr, fr, s > 0 ? 0 : -q, s > 0 ? q : 0, rh, WALL2);
    arcWall(xb - s * fr, zb + fr, fr, s > 0 ? q : Math.PI, s > 0 ? Math.PI : Math.PI + q, rh, WALL2);
    // a track for the lamps, a little way out from the walls
    const tr = 1.25, ty = rh - .1;
    box(xb - s * tr - .02, xb - s * tr + .02, ty, ty + .04, za - tr, zb + tr, DARK, false);
    box(xa + s * .6, xb - s * tr, ty, ty + .04, za - tr - .02, za - tr + .02, DARK, false);
    box(xa + s * .6, xb - s * tr, ty, ty + .04, zb + tr - .02, zb + tr + .02, DARK, false);
    // a bench like a river pebble
    const pb = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), PEBBLE); pb.scale.set(.46, .27, 1.5); pb.position.set(xm, .22, zm); pb.castShadow = pb.receiveShadow = true; scene.add(pb);
    solidRect(xm - .36, zm - 1.4, xm + .36, zm + 1.4); blob(xm, zm, 1.5, 3.6);
    if (r.kind === 'wear') wearAt = { s, xa, xb, za, zb, xm, zm, h: rh };   // the clothing gallery: assets/wear.js fills it
  });

  // every gallery says what it holds, on a linen board beside its door, inside and out
  {
    const TR = window.T, ar = document.documentElement.lang === 'ar', boards = [];
    const ABOUT = {
      egypt: 'Kings, queens and scribes of old Egypt, brought back in oil and colour.',
      people: 'Portraits: singers, neighbours, mothers and children. Every face holds a mood.',
      stories: 'Paintings that tell a story, from the street to the square.',
      places: 'Egypt from the sea to the valley: Alexandria, Sharm El Sheikh, Wadi Degla and the alleys in between.',
      flowers: 'Flowers in jugs and glasses, most of them yellow.',
      animals: 'Cats, a cow with her calf, and one whale.',
      dreams: 'Paintings from the imagination: eyes, angels, the moon, and colour let loose.'
    };
    const LIN = new THREE.MeshLambertMaterial({ color: '#E9DFC8' });
    // each board sits in a thin oak frame, the same wood as the floor, with a small brass-and-black lamp over it throwing a warm pool on the wall
    const bw = oakTex.clone(); bw.repeat.set(.05, .25); bw.offset.set(.03, 0); bw.needsUpdate = true;
    const BFR = new THREE.MeshStandardMaterial({ map: bw, color: '#FFFFFF', roughness: .5 }), LAMPM = new THREE.MeshStandardMaterial({ color: '#2B2A28', roughness: .45, metalness: .4 });
    const poolTex = canvasTex(256, 512, (g, w, h) => {                  // a soft cone of light, from the lamp at the top down over the board
      const im = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = y / h, half = .1 + .38 * Math.pow(v, .7), d = Math.abs(x / w - .5) / half, a = Math.max(0, 1 - d * d) * Math.pow(1 - v, 1.3) * Math.min(1, v * 9) * .62, k = (y * w + x) * 4;
        im.data[k] = 255; im.data[k + 1] = 224; im.data[k + 2] = 172; im.data[k + 3] = a * 255;
      }
      g.putImageData(im, 0, 0);
    });
    const POOL = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const dress = (px, pz, nx) => {
      const G = new THREE.Group(); G.position.set(px, 1.6, pz); G.rotation.y = nx > 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(G);
      const bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .035), BFR); m.position.set(x, y, .006); m.castShadow = true; G.add(m); };
      bar(1.06, .03, 0, .715); bar(1.06, .03, 0, -.715); bar(.03, 1.46, -.515, 0); bar(.03, 1.46, .515, 0);
      // a picture light: a short black arm from the wall over the frame, and a shade that looks down on to the board
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.1), POOL); pool.position.set(0, -.25, -.017); pool.renderOrder = 1; G.add(pool);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .62, 16), LAMPM); tube.rotation.z = Math.PI / 2; tube.position.set(0, .84, .17); G.add(tube);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(.58, .012, .05), new THREE.MeshBasicMaterial({ color: '#FFE9BF', toneMapped: false })); lip.position.set(0, .81, .16); G.add(lip);
      [-.2, .2].forEach(x => { const arm = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .2, 8), LAMPM); arm.rotation.x = Math.PI / 2 - .5; arm.position.set(x, .8, .08); G.add(arm); });
    };
    S.rooms.forEach((r, ri) => {
      const cnt = {}; S.works.forEach(w => { if (w.room === ri) cnt[w.cat] = (cnt[w.cat] || 0) + 1; });
      const cats = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 3); if (!cats.length) return;
      const c = document.createElement('canvas'); c.width = 900; c.height = 1260;
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
      const paint = () => {
        const g = c.getContext('2d'), SER = ar ? "'Alexandria', Tahoma, sans-serif" : "'Playfair Display', Georgia, serif", SAN = ar ? SER : "'Inter', Arial, sans-serif";
        const X = ar ? 820 : 80; g.direction = ar ? 'rtl' : 'ltr'; g.textAlign = ar ? 'right' : 'left';
        g.fillStyle = '#F6F1E6'; g.fillRect(0, 0, 900, 1260);
        g.fillStyle = '#B88900'; g.font = '600 44px ' + SAN; try { g.letterSpacing = ar ? '0px' : '10px'; } catch (e) {}
        g.fillText((ar ? TR('Gallery') : TR('Gallery').toUpperCase()) + ' ' + (ri + 1), X, 140); try { g.letterSpacing = '0px'; } catch (e) {}
        g.fillStyle = '#F2B705'; g.fillRect(ar ? 700 : 80, 178, 120, 8);
        let y = cats.length > 1 ? 350 : 470;
        cats.forEach(k => {
          g.fillStyle = '#1C1C1C'; g.font = '500 ' + (ar ? 108 : 124) + 'px ' + SER; g.fillText(CATS[k], X, y); y += 104;
          g.fillStyle = '#3B3731'; g.font = '400 52px ' + SAN;
          let line = ''; TR(ABOUT[k]).split(' ').forEach(wd => { if (g.measureText(line + wd).width > 740) { g.fillText(line.trim(), X, y); y += 74; line = ''; } line += wd + ' '; });
          g.fillText(line.trim(), X, y); y += 84;
          g.fillStyle = '#6B645A'; g.font = '500 40px ' + SAN; g.fillText(TR('Paintings') + ': ' + cnt[k], X, y); y += 200;
        });
        const lg = g.createLinearGradient(0, 0, 0, 1260); lg.addColorStop(0, 'rgba(255,214,150,.30)'); lg.addColorStop(.45, 'rgba(255,214,150,.08)'); lg.addColorStop(1, 'rgba(60,44,30,.10)'); g.fillStyle = lg; g.fillRect(0, 0, 900, 1260);
        tx.needsUpdate = true;
      };
      paint(); boards.push(paint);
      const face = new THREE.MeshBasicMaterial({ map: tx }), mats = [LIN, LIN, LIN, LIN, LIN, LIN]; mats[r.s > 0 ? 0 : 1] = face;
      const m = new THREE.Mesh(new THREE.BoxGeometry(.03, 1.4, 1), mats); m.position.set(r.s * (W + T + .02), 1.6, r.z0 - 1.25); m.castShadow = true; scene.add(m);
      // and the same board outside, on the hall wall beside the door, so you know what is inside before you go in
      const mo = [LIN, LIN, LIN, LIN, LIN, LIN]; mo[r.s > 0 ? 1 : 0] = face;
      const o = new THREE.Mesh(new THREE.BoxGeometry(.03, 1.4, 1), mo); o.position.set(r.s * (W - .02), 1.6, r.z0 - 1.25); o.castShadow = true; scene.add(o);
      dress(r.s * (W + T + .02), r.z0 - 1.25, r.s); dress(r.s * (W - .02), r.z0 - 1.25, -r.s);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => boards.forEach(f => f()));
  }

  // a few plain things that make it a place: a desk by the door and plants
  const dk = new THREE.Mesh(new THREE.CylinderGeometry(1, .86, 1.02, 40), PEBBLE); dk.scale.set(.5, 1, 1.35); dk.position.set(-W + 1, .51, N.lobby - 4.9); dk.castShadow = dk.receiveShadow = true; scene.add(dk);
  const dt = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, .05, 40), OAK); dt.scale.set(.5, 1, 1.35); dt.position.set(-W + 1, 1.045, N.lobby - 4.9); dt.castShadow = true; scene.add(dt);
  solidRect(-W + .5, N.lobby - 6.2, -W + 1.5, N.lobby - 3.6);
  blob(-W + .95, N.lobby - 4.9, 1.9, 3.6);
  const potG = new THREE.CylinderGeometry(.27, .19, .52, 20), leafM = new THREE.MeshLambertMaterial({ color: '#6E7E52', flatShading: true }), trunkM = new THREE.MeshLambertMaterial({ color: '#7A5A3C' });
  const plant = (x, z, h) => {
    const G = new THREE.Group(); G.position.set(x, 0, z);
    const pot = new THREE.Mesh(potG, WHITE); pot.position.y = .26; G.add(pot);
    const tk = new THREE.Mesh(new THREE.CylinderGeometry(.025, .04, h, 8), trunkM); tk.position.y = .5 + h / 2; tk.rotation.z = .05; G.add(tk);
    let q = x * 13.7 + z * 3.1; const rn = () => { q = Math.sin(q * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); };
    for (let i = 0; i < 7; i++) {
      const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(.2 + rn() * .2, 1), leafM);
      lf.position.set((rn() - .5) * .6, .55 + h + (rn() - .35) * .7, (rn() - .5) * .6); lf.scale.y = .8; G.add(lf);
    }
    G.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    scene.add(G); solidRect(x - .25, z - .25, x + .25, z + .25); blob(x, z, 1.3, 1.3);
  };
  plant(W - .85, N.lobby - .9, 1.15); plant(-W + .85, N.lobby - .9, 1.0);

  const ticks = []; logoTick = t => { if (reduceMotion) return; const s = t / 1000; for (const f of ticks) f(s); };
  // the music: a gramophone on a pebble stand, on the right as you come in. Its horn opens like a sunflower, the record turns
  // while something plays, notes drift out of the horn, and a small card beside it says what is on. Tap it to choose.
  {
    const TR = window.T, G = new THREE.Group(), ry = -.76; G.position.set(3.3, 0, 1.3); G.rotation.y = ry; scene.add(G);
    const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
    const BRASS = new THREE.MeshStandardMaterial({ color: '#F2B705', roughness: .42, metalness: .3 });
    const INKM = new THREE.MeshStandardMaterial({ color: '#1E1D1C', roughness: .45 });
    add(new THREE.CylinderGeometry(.4, .33, .95, 40), PEBBLE, 0, .475, 0);
    add(new THREE.CylinderGeometry(.43, .43, .04, 40), OAK, 0, .97, 0);
    add(new THREE.BoxGeometry(.56, .1, .46), INKM, 0, 1.04, 0);
    add(new THREE.BoxGeometry(.58, .012, .48), BRASS, 0, 1.094, 0);
    add(new THREE.CylinderGeometry(.2, .2, .016, 48), INKM, .04, 1.108, .02);
    const recT = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#161514'; g.fillRect(0, 0, w, h);
      for (let r = 46; r < 124; r += 3) { g.strokeStyle = 'rgba(255,255,255,' + (.05 + .07 * Math.abs(Math.sin(r * 1.7))) + ')'; g.lineWidth = 1; g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
      g.fillStyle = '#F2B705'; g.beginPath(); g.arc(128, 128, 42, 0, 7); g.fill();
      g.fillStyle = '#1E1D1C'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.beginPath(); g.ellipse(128 + Math.cos(a) * 24, 128 + Math.sin(a) * 24, 9, 4, a, 0, 7); g.fill(); }
      g.beginPath(); g.arc(128, 128, 11, 0, 7); g.fill(); g.fillStyle = '#FFFDF8'; g.beginPath(); g.arc(128, 128, 3, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 124, -.5, -.1); g.fill();
    });
    const rec = new THREE.Mesh(new THREE.CircleGeometry(.192, 48), new THREE.MeshStandardMaterial({ map: recT, roughness: .35 }));
    rec.rotation.x = -Math.PI / 2; rec.position.set(.04, 1.118, .02); G.add(rec);
    // the arm
    const arm = new THREE.Group(); arm.position.set(.23, 1.13, -.15); G.add(arm);
    const ar = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .25, 8), BRASS); ar.rotation.x = Math.PI / 2; ar.position.set(0, .02, .125); arm.add(ar);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(.03, .022, .045), INKM); hd.position.set(0, .012, .25); arm.add(hd);
    const pv = new THREE.Mesh(new THREE.CylinderGeometry(.022, .026, .05, 16), BRASS); arm.add(pv);
    arm.rotation.y = -.95;
    // the neck and the horn
    const A = new THREE.Vector3(-.19, 1.09, -.15), B = new THREE.Vector3(-.2, 1.5, -.13), D = new THREE.Vector3(.22, .66, .72).normalize();
    const neck = new THREE.CatmullRomCurve3([A, new THREE.Vector3(-.23, 1.3, -.19), new THREE.Vector3(-.235, 1.43, -.19), B]);
    const nk = new THREE.Mesh(new THREE.TubeGeometry(neck, 24, .024, 10), BRASS); nk.castShadow = true; G.add(nk);
    const HL = .66, pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push(new THREE.Vector2(.024 + .36 * Math.pow(t, 2.5), HL * t)); }
    const hg = new THREE.LatheGeometry(pts, 64), hp = hg.attributes.position;
    for (let i = 0; i < hp.count; i++) {   // the rim is cut into petals
      const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i), t = y / HL, k = 1 + .13 * Math.pow(t, 4) * Math.cos(9 * Math.atan2(z, x));
      hp.setXYZ(i, x * k, y + .03 * Math.pow(t, 4) * Math.cos(9 * Math.atan2(z, x)), z * k);
    }
    hg.computeVertexNormals();
    const horn = new THREE.Mesh(hg, BRASS); horn.add(new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: '#C98A00', roughness: .6, side: THREE.BackSide }))); horn.position.copy(B); horn.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D); horn.castShadow = true; G.add(horn);
    const hq = horn.quaternion.clone();
    // notes out of the horn
    const noteT = ['♪', '♫'].map((ch, i) => canvasTex(96, 96, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = i ? '#F2B705' : '#1E1D1C'; g.font = '82px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 48, 52); }));
    const mouth = B.clone().addScaledVector(D, HL * .9), notes = [];
    for (let i = 0; i < 7; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteT[i % 2], transparent: true, opacity: 0, depthWrite: false })); sp.scale.setScalar(.1); G.add(sp); notes.push(sp); }
    // the card beside it
    add(new THREE.CylinderGeometry(.012, .012, 1.0, 10), INKM, .7, .5, .22); add(new THREE.CylinderGeometry(.13, .14, .02, 24), INKM, .7, .01, .22);
    const cc = document.createElement('canvas'); cc.width = 840; cc.height = 600;
    const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace; ct.anisotropy = 4;
    const sign = add(new THREE.BoxGeometry(.62, .443, .012), [INKM, INKM, INKM, INKM, new THREE.MeshBasicMaterial({ map: ct }), INKM], .7, 1.12, .225); sign.rotation.x = -.42;
    let last = null;
    const show = tr => {
      last = tr; const g = cc.getContext('2d'), ar = document.documentElement.lang === 'ar', F = ar ? "'Alexandria', Tahoma, sans-serif" : "'Playfair Display', Georgia, serif";
      g.fillStyle = '#FFFDF8'; g.fillRect(0, 0, 840, 600); g.textAlign = 'center'; g.direction = ar ? 'rtl' : 'ltr';
      g.fillStyle = '#B88900'; g.font = "600 38px 'Inter', Arial, sans-serif"; try { g.letterSpacing = ar ? '0px' : '7px'; } catch (e) {}
      g.fillText(ar ? TR('Now playing') : TR('Now playing').toUpperCase(), 420, 96); try { g.letterSpacing = '0px'; } catch (e) {}
      g.fillStyle = '#1C1C1C'; let fs = 100; const name = TR(tr.t); do { g.font = '500 ' + fs + 'px ' + F; fs -= 4; } while (g.measureText(name).width > 760 && fs > 30);
      g.fillText(name, 420, 270);
      g.fillStyle = '#6B645A'; g.font = '400 54px ' + (ar ? F : "'Inter', Arial, sans-serif"); g.fillText(TR(tr.by), 420, 360);
      g.fillStyle = '#F2B705'; g.fillRect(370, 416, 100, 6);
      g.fillStyle = '#3B3731'; g.font = '500 40px ' + (ar ? F : "'Inter', Arial, sans-serif"); g.fillText(TR('Tap to choose the music'), 420, 510);
      ct.needsUpdate = true;
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => last && show(last));
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 1.1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.position.set(.2, 1.15, .1); hit.userData.music = true; G.add(hit); clickables.push(hit);
    solidRect(2.75, .8, 3.85, 1.8); solidRect(3.45, 1.75, 4.05, 2.2); blob(3.35, 1.35, 1.9, 1.9);
    let amt = 0, spin = 0, lt = 0;
    ticks.push(s => {
      const dt = Math.min(.1, s - lt); lt = s; const on = entered && music.sounding();
      amt += ((on ? 1 : 0) - amt) * Math.min(1, dt * 2.5); spin += dt * 3.3 * amt; rec.rotation.z = -spin;
      arm.rotation.y = -.95 + .3 * amt + Math.sin(s * 1.3) * .008 * amt;
      const b = music.beat(s * 1000), pu = 1 + .035 * amt * Math.pow(.5 + .5 * Math.cos(b * 6.283), 3);
      horn.quaternion.copy(hq); horn.rotateY(Math.sin(s * .5) * .05 * amt); horn.scale.set(pu, 1, pu);
      notes.forEach((n, i) => {
        const p = (s * .16 + i / notes.length) % 1;
        n.position.copy(mouth).addScaledVector(D, p * .45); n.position.y += p * 1.25; n.position.x += Math.sin(s * 1.4 + i * 2.1) * .16 * p; n.position.z += Math.cos(s * 1.1 + i * 1.3) * .1 * p;
        n.material.opacity = Math.sin(Math.PI * p) * amt * .95; n.material.rotation = Math.sin(s * 1.7 + i) * .35; n.scale.setScalar(.09 + .07 * p);
      });
    });
    const f = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
    juke = { show, view: () => { const k = innerWidth < innerHeight ? 3.3 : 2.9, p = new THREE.Vector3(3.42 + f.x * k, EYE, 1.36 + f.z * k); return { p, yaw: Math.atan2(p.x - 3.42, p.z - 1.36), pitch: innerWidth < innerHeight ? -.42 : -.36 }; }, far: () => Math.hypot(pos.x - 3.3, pos.z - 1.3) > 4.6 };
    music.label();
  }
  // the far wall: the totem mark, built as a standing sculpture that fills the end of the hall. A sunflower sits in the eye and looks at whoever walks up;
  // its petals open and close, the eye blinks, the sun turns its rays, and now and then a petal lets go and falls.
  // It stands on a round stone plinth inside the curve of the wall, and the wall behind it is washed with warm light so the dark lines read from the gate.
  {
    const SC = 2.7, PY = .56, Z0 = -L - 3.3, EY = 3.75, EW = 2.55, EH = 1.08;
    const INK = new THREE.MeshStandardMaterial({ color: '#171615', roughness: .36 }), SUN = new THREE.MeshStandardMaterial({ color: '#F2B705', roughness: .5, emissive: '#F2A500', emissiveIntensity: .42 });
    const SUN2 = new THREE.MeshStandardMaterial({ color: '#E29C00', roughness: .55, emissive: '#D98A00', emissiveIntensity: .3 }), SEED = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: .7 });
    const T3 = new THREE.Group(); T3.position.set(0, PY, Z0); T3.scale.setScalar(SC); scene.add(T3);
    // the plinth: two low drums of the wall's own stone
    const PR = 3.5, drum = (r, y0, y1) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 72), WHITE); o.position.set(0, (y0 + y1) / 2, Z0); o.castShadow = o.receiveShadow = true; scene.add(o); };
    drum(PR, 0, .2); drum(PR - .75, .2, PY);
    // the hall floor carries on into the curve, so the plinth stands on stone
    { const g = new THREE.CircleGeometry(AR - .02, 64).rotateX(-Math.PI / 2).translate(0, -.006, -L + ad), q = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / fw + .5, (zc - q.getZ(i)) / fl + .5);
      const o = new THREE.Mesh(g, floorMesh.material); o.receiveShadow = true; scene.add(o); }
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, b = (i + 1) / 14 * Math.PI * 2; COLL.push([Math.cos(a) * PR, Z0 + Math.sin(a) * PR, Math.cos(b) * PR, Z0 + Math.sin(b) * PR]); }
    // the light: a warm halo on the curved wall behind the eye and the sun, a wash rising from the floor, and a pool of light on the floor before the plinth.
    // They are painted light (no extra lamps for the graphics card), so phones pay nothing for them.
    const AW = Math.PI * AR, eyeV = 1 - (PY + (EY + EH * .7) * SC) / N.h;
    const washTex = canvasTex(512, 512, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
      const halo = (cy, rx, ry, stops) => { g.save(); g.translate(w / 2, cy * h); g.scale(rx * w, ry * h); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); };
      halo(eyeV, 11.5 / AW, 11.5 / N.h, [[0, 'rgba(255,232,186,.95)'], [.35, 'rgba(255,214,150,.62)'], [.7, 'rgba(255,196,120,.2)'], [1, 'rgba(255,190,110,0)']]);
      halo(1, 12 / AW, 9 / N.h, [[0, 'rgba(255,226,176,.5)'], [1, 'rgba(255,210,150,0)']]);
    });
    const wash = new THREE.Mesh(new THREE.CylinderGeometry(AR - .05, AR - .05, N.h, 64, 1, true, Math.PI / 2, Math.PI), new THREE.MeshBasicMaterial({ map: washTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, fog: false }));
    wash.position.set(0, N.h / 2, -L + ad); scene.add(wash);
    const poolTex = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,226,176,.55)'); r.addColorStop(.5, 'rgba(255,214,150,.2)'); r.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(22, 15), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(0, .02, Z0 + 3.2); pool.renderOrder = 2; scene.add(pool);
    // four small lamps set on the lower drum, turned up at it
    const lampG = new THREE.CylinderGeometry(.13, .15, .13, 20), lensG = new THREE.CircleGeometry(.1, 20), lensM = new THREE.MeshBasicMaterial({ color: '#FFE9BC', fog: false });
    [-1.15, -.42, .42, 1.15].forEach(a => { const x = Math.sin(a) * (PR - .38), z = Z0 + Math.cos(a) * (PR - .38), c = new THREE.Mesh(lampG, DARK), l = new THREE.Mesh(lensG, lensM); c.position.set(x, .265, z); l.rotation.x = -Math.PI / 2; l.position.set(x, .333, z); scene.add(c, l); });
    const add = (g, m, p = T3) => { const o = new THREE.Mesh(g, m); o.castShadow = true; p.add(o); return o; };
    // the stem: a column that flares at the foot and under the eye
    const st = new THREE.Shape(), sw = y => .2 + .27 * Math.pow(Math.abs(y - 1.3) / 1.3, 2.6);
    for (let i = 0; i <= 30; i++) { const y = 2.6 * i / 30; i ? st.lineTo(sw(y), y) : st.moveTo(sw(y), y); }
    for (let i = 30; i >= 0; i--) { const y = 2.6 * i / 30; st.lineTo(-sw(y), y); }
    const sg = new THREE.ExtrudeGeometry(st, { depth: .3, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 4, curveSegments: 30 }); sg.translate(0, 0, -.15);
    add(sg, INK);
    // the eye: two lids drawn as thick brush lines
    const lid = (s, r) => {
      const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push(new THREE.Vector3(-EW + 2 * EW * u, s * EH * Math.pow(Math.sin(Math.PI * u), .82), 0)); }
      const G = new THREE.Group(); G.position.y = EY; T3.add(G); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, r, 14), INK, G); return G;
    };
    const up = lid(1, .12); lid(-1, .095);
    [-1, 1].forEach(s => { const c = add(new THREE.SphereGeometry(.13, 16, 12), INK); c.position.set(s * EW, EY, 0); });
    // the sunflower in it
    const iris = new THREE.Group(); iris.position.set(0, EY, .1); iris.scale.setScalar(1.08); T3.add(iris);
    const pg = new THREE.SphereGeometry(1, 18, 12), pa = pg.attributes.position;
    for (let i = 0; i < pa.count; i++) { const y = (pa.getY(i) + 1) / 2, k = Math.pow(Math.sin(Math.PI * Math.pow(y, .8)), .7); pa.setXYZ(i, pa.getX(i) * .19 * k, y, pa.getZ(i) * .035 + y * y * .1 + Math.abs(pa.getX(i)) * .05 * k); }
    pg.computeVertexNormals();
    const petals = [];
    [[13, .8, .3, SUN, .02], [13, .62, .28, SUN2, -.05]].forEach(([n, len, r0, mat, z], ring) => {
      for (let i = 0; i < n; i++) {
        const a = (i + ring * .5) / n * Math.PI * 2, p = add(pg, mat, iris);
        p.rotation.order = 'ZXY'; p.rotation.z = a - Math.PI / 2; p.position.set(Math.cos(a) * r0, Math.sin(a) * r0, z); p.scale.set(1, len, 1);
        petals.push({ p, a, ring });
      }
    });
    const NSD = 150, seeds = new THREE.InstancedMesh(new THREE.SphereGeometry(.034, 8, 6), SEED, NSD), D = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < NSD; i++) {
      const r = .36 * Math.sqrt((i + .5) / NSD), a = i * 2.39996;
      D.position.set(Math.cos(a) * r, Math.sin(a) * r, .06 + .13 * Math.sqrt(1 - Math.pow(r / .4, 2))); D.scale.setScalar(.75 + r * 1.6); D.updateMatrix();
      seeds.setMatrixAt(i, D.matrix); seeds.setColorAt(i, col.set(i % 5 === 0 ? '#C98A12' : i % 2 ? '#3A2411' : '#24160B'));
    }
    const heart = new THREE.Group(); iris.add(heart); heart.add(seeds);
    const dome = add(new THREE.SphereGeometry(.4, 32, 16), new THREE.MeshStandardMaterial({ color: '#1F130A', roughness: .8 }), heart); dome.scale.z = .36;
    // the sun over it: a half ring and eleven rays
    const sun = new THREE.Group(); sun.position.set(0, EY + EH + .05, 0); T3.add(sun);
    add(new THREE.TorusGeometry(1.02, .13, 16, 60, Math.PI), SUN, sun);
    [-1, 1].forEach(s => { const c = add(new THREE.SphereGeometry(.13, 14, 10), SUN, sun); c.position.x = s * 1.02; });
    const rg = new THREE.CapsuleGeometry(.075, .5, 6, 14), rays = [];
    for (let i = 0; i < 11; i++) { const a = Math.PI * (i + .5) / 11, r = add(rg, SUN, sun); r.rotation.z = a - Math.PI / 2; rays.push({ r, a }); }
    // petals that let go
    const NF = 9, fall = new THREE.InstancedMesh(pg, SUN, NF), fs = []; fall.castShadow = true; scene.add(fall);
    for (let i = 0; i < NF; i++) fs.push({ o: i / NF, x: (Math.sin(i * 7.3) * .5) * 4.2, sp: .055 + (i % 3) * .012, ph: i * 2.1 });
    blob(0, Z0 + .1, PR * 2 + 3, PR * 2 + 3);
    let look = 0, lx = 0;
    const pose = s => {
      // a blink every few seconds; the flower closes with it
      const bt = s % 6.5, bl = bt < .5 ? Math.sin(Math.PI * bt / .5) : 0;
      up.scale.y = 1 - 1.72 * bl;
      for (const m of petals) m.p.rotation.x = .1 + m.ring * .22 + .13 * Math.sin(s * 1.5 - m.a * 2 + m.ring) + bl * 1.05;
      heart.rotation.z = s * .22;
      const ty = Math.max(-.75, Math.min(.75, Math.atan2(pos.x, Math.max(1.5, pos.z - Z0)) * 1.5)), tx = Math.max(-.62, Math.min(.62, pos.x * .2));
      look += (ty - look) * .07; lx += (tx - lx) * .07;
      iris.rotation.y = look; iris.position.x = lx; iris.rotation.x = -.06 + .03 * Math.sin(s * .7);
      sun.rotation.z = .05 * Math.sin(s * .5);
      for (const m of rays) { const d = 1.5 + .13 * Math.sin(s * 2.2 - m.a * 3); m.r.position.set(Math.cos(m.a) * d, Math.sin(m.a) * d, 0); m.r.scale.y = 1 + .22 * Math.sin(s * 2.2 - m.a * 3 + .8); }
      fs.forEach((f, i) => {
        const u = (s * f.sp + f.o) % 1, y = PY + (6.6 - u * 6.7) * SC;
        D.position.set(f.x * SC * .8 + Math.sin(s * .9 + f.ph) * 1.1, Math.max(.06, y), Z0 + 2 + Math.cos(s * .7 + f.ph) * 1.2); D.rotation.set(s * 1.3 + f.ph, s * .8 + f.ph, Math.sin(s + f.ph) * 1.2);
        D.scale.setScalar((u < .06 ? u / .06 * .55 : u > .96 ? 0 : .55) * SC * .62); D.scale.y *= .8; D.updateMatrix(); fall.setMatrixAt(i, D.matrix);
      });
      fall.instanceMatrix.needsUpdate = true;
    };
    pose(1.6);
    ticks.push(pose);
  }
  // two more moving pieces share the hall with it. Both are drawn by the graphics card from shapes and maths, so they stay sharp at any distance.
  const GLN = `
    float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= .5; } return s; }`;
  const markTex = n => { const t = new THREE.TextureLoader().load('img/marks/' + n + '.webp'); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t; };
  const ASP = { 'profile-icon': 900 / 885, 'eye-icon': 900 / 526, 'totem-icon': 692 / 900 }, MK = Object.keys(ASP);

  // 1. a garden of its own, in front of the glass at the way in, and the gate of the museum: you arrive outside its tall clay gate, come in under the arch and walk through to the open panes. Clay walls wind like ribbons, rise and fall,
  // and carry planting on their tops; plain clay discs lie on the ground like stepping stones. On the tall curve that faces the door, one mark at a time
  // is painted in ink over gold, runs off like wet paint, and the next follows
  {
    const mk = MK.map(markTex), CZ = -18.5, R = 1.9, GX = 24, DEP = 17.6, FR = 4.6, FP = .96, FX = 24.3 - 4.6 * Math.cos(.96), FZ0 = -18.5 + 7.2 - 4.6 * Math.sin(.96), ZE = N.lobby + T;
    const XG = 15.2, M = (x, z) => [z - CZ, ZE + DEP - (x - XG)];   // XG: the garden is drawn in its own fixed frame, so it no longer moves when the galleries get deeper                          // the court is drawn lying along x, then turned to stand in front of the door
    const put = (g, m, x, y, z, par = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); par.add(o); return o; };
    const GW = REAL ? stoneMat(LOOK.real.garden, .42, { side: THREE.DoubleSide }) : worldTex(new THREE.MeshLambertMaterial({ color: '#FFFDF9', side: THREE.DoubleSide, emissive: '#FFF3DC', emissiveIntensity: .06 }), limeTex, .3); TUNE_M.garden = GW;
    const CLAY = GW;                                                                   // everything in the garden is white lime plaster, like the building
    const CAP = new THREE.MeshLambertMaterial({ color: '#F4ECDD', side: THREE.DoubleSide, emissive: '#FBF4E6', emissiveIntensity: .05 });
    let q = 11; const rn = () => (q = (q * 16807) % 2147483647) / 2147483647;
    // a wall drawn as a line on the ground, then pulled up to a height that changes along it
    const ribbon = (P2, hf, th = .2, solid = true, raw = false, mat = CLAY) => {
      const cv = new THREE.CatmullRomCurve3(P2.map(([x, z]) => raw ? [x, z] : M(x, z)).map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.ceil(cv.getLength() / .22), pts = cv.getSpacedPoints(n);
      const V = [], UV = [], I = [], IT = [], hs = [], nr = [];
      pts.forEach((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, nx = -tz / l * th / 2, nz = tx / l * th / 2, h = hf(i / n), u = i * .22 / 2;
        hs.push(h); nr.push([nx, nz]);
        V.push(p.x + nx, 0, p.z + nz, p.x + nx, h, p.z + nz, p.x - nx, 0, p.z - nz, p.x - nx, h, p.z - nz, p.x + nx * 1.5, h + .001, p.z + nz * 1.5, p.x - nx * 1.5, h + .001, p.z - nz * 1.5, p.x + nx * 1.5, h - .07, p.z + nz * 1.5, p.x - nx * 1.5, h - .07, p.z - nz * 1.5);
        UV.push(u, 0, u, h / 2, u, 0, u, h / 2, u, 0, u, .1, u, 0, u, 0);
        if (i) { const k = i * 8, j = k - 8; I.push(j, k, j + 1, j + 1, k, k + 1, j + 2, j + 3, k + 2, k + 2, j + 3, k + 3); IT.push(j + 4, k + 4, j + 5, j + 5, k + 4, k + 5, j + 4, j + 6, k + 4, k + 4, j + 6, k + 6, j + 5, k + 5, j + 7, j + 7, k + 5, k + 7); if (solid && i % 2 === 0) COLL.push([pts[i - 2].x, pts[i - 2].z, p.x, p.z]); }
      });
      [0, n * 8].forEach(k => I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
      g.setIndex(I.concat(IT)); g.addGroup(0, I.length, 0); g.addGroup(I.length, IT.length, 1); g.computeVertexNormals();
      const m = new THREE.Mesh(g, [mat, CAP]); m.castShadow = m.receiveShadow = true; scene.add(m);
      return { pts, hs, n };
    };
    const hump = (lo, hi, k = 1, ph = 0) => t => lo + (hi - lo) * (.5 - .5 * Math.cos(t * Math.PI * 2 * k + ph)) * Math.min(1, t * 9 + .25, (1 - t) * 9 + .25);
    // the wall round the court: one closed sweep, open only where the walk comes in
    const arc = (a0, a1) => { const o = []; for (let i = 0; i <= 22; i++) { const a = a0 + (a1 - a0) * i / 22; o.push([GX - (8.8 + 1.2 * Math.sin(a * 3)) * Math.cos(a), CZ + (13.8 + 1.8 * Math.sin(a * 2 + 1)) * Math.sin(a)]); } return o; };
    const ringL = arc(.36, Math.PI - .5), ringR = arc(Math.PI + .5, Math.PI * 2 - .36);                 // two arms: from the gate round to the glass front
    ringL[0] = [XG, CZ + 4.3]; ringL[22] = [XG + DEP, CZ + W + T / 2]; ringR[0] = [XG + DEP, CZ - W - T / 2];          // the arms grow out of the hall walls themselves ringR[22] = [X1 + T, CZ - 4.3];
    const ring = ringL.concat(ringR), wallH = k => t => 2.5 + .55 * Math.sin(t * 15 + k) + .3 * Math.sin(t * 6.5 + 2 + k);
    const armH = t => { const u = Math.max(0, (t - .74) / .26), e = u * u * (3 - 2 * u); return 2.4 + .6 * Math.sin(t * 13) * (1 - e) + (N.h - 2.4) * Math.pow(e, 1.7) + 1.6 * Math.sin(u * Math.PI * 2.5) * e * (1 - e) * 4; };     // the hall walls run on as two great white curves that hold the start of the garden, falling to a planted wall by the gate     // the two arms are white, like the building: calm near the gate, sweeping up as they reach the obelisks
    const ribs = [ribbon(ringL, armH, T, true, false, GW)], ribR = ribbon(ringR, t => armH(1 - t), T, true, false, GW);
    // the gate of the museum: a tall clay front with one great arch, a pale line round it, and two low planted walls that lead you up to it
    const GZ = ZE + DEP, GO = 3.8, GS = 4.3;
    {
      const sh = new THREE.Shape(); sh.moveTo(-5.3, 0); sh.lineTo(5.3, 0); sh.lineTo(5.3, 4.6); sh.absellipse(0, 4.6, 5.3, 4.5, 0, Math.PI, false); sh.lineTo(-5.3, 0);
      const ho = new THREE.Path(); ho.moveTo(-GO, 0); ho.lineTo(-GO, GS); ho.absarc(0, GS, GO, Math.PI, 0, true); ho.lineTo(GO, 0); ho.closePath(); sh.holes.push(ho);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 48 }); g.translate(0, 0, GZ - .5);
      const m = new THREE.Mesh(g, CLAY); m.castShadow = m.receiveShadow = true; scene.add(m);
      [-.53, .53].forEach(dz => { put(new THREE.TorusGeometry(GO + .14, .07, 10, 72, Math.PI), CAP, 0, GS, GZ + dz); [-1, 1].forEach(sd => put(new THREE.CylinderGeometry(.07, .07, GS, 10), CAP, sd * (GO + .14), GS / 2, GZ + dz)); });
      [-1, 1].forEach(sd => solidRect(sd * GO, GZ - .5, sd * 5.3, GZ + .5));
    }
    const walkIn = [-1, 1].map(sd => ribbon([[sd * 4.9, GZ + .5], [sd * 4.5, GZ + 3.5], [sd * 5.6, GZ + 7], [sd * 4.2, GZ + 10.6], [sd * 1.2, GZ + 12.2], [0, GZ + 12.4]].slice(0, sd > 0 ? 6 : 5).concat(sd > 0 ? [] : [[-1.2, GZ + 12.2], [0, GZ + 12.4]]), t => .55 + .75 * Math.sin(Math.min(1, t * 1.25) * Math.PI) ** 2 + .25, .2, true, true));
    { const gp = gravelTex.clone(); gp.repeat.set(4, 5); gp.needsUpdate = true; const pv = new THREE.Mesh(new THREE.PlaneGeometry(12, 13.4), new THREE.MeshLambertMaterial({ map: gp, emissive: '#CBC4B6', emissiveIntensity: .18 })); pv.rotation.x = -Math.PI / 2; pv.position.set(0, .014, GZ + 6.4); pv.receiveShadow = true; scene.add(pv); }
    // the tall curve stands to the right of the walk, turned towards you as you come in, so the way to the door stays open
    const feat = []; for (let i = 0; i <= 16; i++) { const a = FP - .95 + 1.9 * i / 16; feat.push([FX + FR * Math.cos(a), FZ0 + FR * Math.sin(a)]); }
    ribs.push(ribbon(feat, t => .9 + 3.5 * Math.pow(Math.sin(t * Math.PI), 1.6), .24, true, false, GW));
    // and the ribbons that wander between
    ribs.push(ribbon([[17.6, -14.4], [19.2, -13.5], [20.6, -14.3]], hump(.4, .8, 1, 0), .2, true, false, GW));
    ribs.push(ribbon([[17.3, -23.4], [19.8, -26.6], [23.4, -27.2], [26, -25], [28.8, -26.6], [30.6, -24]], hump(.5, 2.1, 1.5, 2.2), .2, true, false, GW));
    ribs.push(ribbon([[20.8, -22.2], [23.6, -22.9], [26.6, -22], [29.4, -22.8], [31.6, -22.3]], hump(.45, 1.5, 2, 0), .2, true, false, GW));         // two low ribbons either side of the walk, running to the door
    ribs.push(ribbon([[27.6, -14.9], [29.6, -14.1], [31.6, -14.7]], hump(.45, 1.3, 1, 0), .2, true, false, GW));
    // pale gravel underfoot, and islands of grass
    const gv = gravelTex.clone(); gv.repeat.set(.35, .35); gv.needsUpdate = true;
    const fs = new THREE.Shape(); ring.map(([x, z]) => M(x, z)).forEach(([x, z], i) => i ? fs.lineTo(x, -z) : fs.moveTo(x, -z)); fs.closePath();
    const paved = new THREE.Mesh(new THREE.ShapeGeometry(fs), (REAL ? stoneMat('#FFFFFF', 1 / 2.4, { map: pbrTex('floor-c.webp', true), bump: .3, roughness: 1 }) : new THREE.MeshLambertMaterial({ map: gv, emissive: '#CBC4B6', emissiveIntensity: .18 }))); paved.rotation.x = -Math.PI / 2; paved.position.y = .016; paved.receiveShadow = true; scene.add(paved); TUNE_M.paved = paved.material;
    const gt = grassTex.clone(); gt.repeat.set(.6, .6); gt.needsUpdate = true; const LAWN = new THREE.MeshLambertMaterial({ map: gt, emissive: '#5E7A3A', emissiveIntensity: .4 });
    const isles = [[20.2, -7.6, 2.2, 1.3], [27.6, -6.8, 2.4, 1.5], [22, -29.2, 2.6, 1.2], [29.6, -10.2, 1.5, 1.1]];
    isles.forEach(v => { [v[0], v[1]] = M(v[0], v[1]); [v[2], v[3]] = [v[3], v[2]]; });
    isles.forEach(([x, z, a, b]) => { const s = new THREE.Shape(); s.absellipse(x, -z, a, b, 0, Math.PI * 2); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 40), LAWN); m.rotation.x = -Math.PI / 2; m.position.y = .03; m.receiveShadow = true; scene.add(m); });
    // planting: low green and sunflowers on top of the walls and in the grass
    const headS = new THREE.Shape(); for (let i = 0; i <= 208; i++) { const a = i / 208 * Math.PI * 2, r = .14 + .19 * Math.pow(Math.abs(Math.sin(a * 6.5)), .55); i ? headS.lineTo(r * Math.cos(a), r * Math.sin(a)) : headS.moveTo(r * Math.cos(a), r * Math.sin(a)); }
    const headG = new THREE.ShapeGeometry(headS), head2G = headG.clone().rotateZ(Math.PI / 13).scale(.8, .8, 1), seedG = new THREE.CircleGeometry(.13, 20), stemG = new THREE.CylinderGeometry(.018, .026, 1, 6).translate(0, .5, 0);
    const leafS = new THREE.Shape(); leafS.moveTo(0, 0); leafS.bezierCurveTo(.12, .05, .14, .2, 0, .34); leafS.bezierCurveTo(-.14, .2, -.12, .05, 0, 0); const leafG = new THREE.ShapeGeometry(leafS, 6);
    const Y1 = new THREE.MeshLambertMaterial({ color: '#F2B705', side: THREE.DoubleSide, emissive: '#F2B705', emissiveIntensity: .25 }), Y2 = new THREE.MeshLambertMaterial({ color: '#FFD24A', side: THREE.DoubleSide, emissive: '#FFD24A', emissiveIntensity: .25 });
    const GRN = new THREE.MeshLambertMaterial({ color: '#5C7046', side: THREE.DoubleSide }), SEED = new THREE.MeshLambertMaterial({ color: '#3A2A1C' });
    const flowers = [], bushes = [], hang = [];
    const flower = (x, y, z, h, face) => {
      const G = new THREE.Group(); G.position.set(x, y, z); scene.add(G);
      put(stemG, GRN, 0, 0, 0, G).scale.y = h;
      const H = new THREE.Group(); H.position.y = h; H.rotation.y = face + (rn() - .5) * .8; G.add(H);
      const F = new THREE.Group(); F.rotation.x = .25; F.scale.setScalar(.8 + rn() * .5); H.add(F);
      put(headG, Y1, 0, 0, -.006, F); put(head2G, Y2, 0, 0, 0, F); put(seedG, SEED, 0, 0, .008, F);
      G.traverse(o => { if (o.isMesh) o.castShadow = true; });
      flowers.push({ G, F, p: rn() * 6.3, k: .6 + rn() * .5 });
    };
    const stepF = touch ? 2 : 1, [GCX, GCZ] = M(GX, CZ);
    const plantTop = (rb, t0, t1, fl = .55) => {
      let nf = 0;
      for (let i = Math.round(t0 * rb.n); i <= Math.round(t1 * rb.n); i++) {
        const p = rb.pts[i], h = rb.hs[i];
        if (i % 2 === 0) bushes.push([p.x + (rn() - .5) * .12, h + .08, p.z + (rn() - .5) * .12, .16 + rn() * .16]);
        if (rn() < .5) hang.push([p.x, h + .02, p.z, rn() * 6.3, .7 + rn() * .9]);
        if ((nf += .22) > fl * .75 * stepF * (.7 + rn() * .6)) { nf = 0; flower(p.x, h + .05, p.z, .45 + rn() * .6, Math.atan2(GCX - p.x, GCZ - p.z)); }
      }
    };
    walkIn.forEach(w => plantTop(w, .08, .8, .6)); plantTop(ribs[0], .04, .44, .7); plantTop(ribR, .56, .96, .7);
    plantTop(ribs[1], .0, .24); plantTop(ribs[1], .76, 1);
    plantTop(ribs[2], 0, 1, 2); plantTop(ribs[3], .08, .4); plantTop(ribs[3], .58, .95); plantTop(ribs[4], .05, .95, .6); plantTop(ribs[5], .05, .95, .6);
    isles.forEach(([x, z, a, b], k) => { for (let i = 0; i < (touch ? 8 : 18); i++) { const an = rn() * 6.3, r = Math.sqrt(rn()) * .85; flower(x + Math.cos(an) * a * r, .03, z + Math.sin(an) * b * r, .8 + rn() * 1.1, Math.atan2(GCX - x, GCZ - z)); } for (let i = 0; i < 9; i++) { const an = i / 9 * 6.28 + rn() * .3; bushes.push([x + Math.cos(an) * a * .78, .12, z + Math.sin(an) * b * .78, .2 + rn() * .16]); } });
    const D0 = new THREE.Object3D(), BOX = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: .92, metalness: 0 }), bm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), BOX, bushes.length), bc = new THREE.Color();   // clipped boxwood: smooth, deep green, each ball a shade apart bm.castShadow = true; bm.frustumCulled = false;
    bushes.forEach(([x, y, z, s], i) => { D0.position.set(x, y, z); D0.rotation.set(0, i, 0); D0.scale.set(s, s * .8, s); D0.updateMatrix(); bm.setMatrixAt(i, D0.matrix); bm.setColorAt(i, bc.set('#2E4728').offsetHSL((rn() - .5) * .03, (rn() - .5) * .08, (rn() - .5) * .06)); }); scene.add(bm);
    const hm = new THREE.InstancedMesh(leafG, GRN, hang.length * 3); hm.frustumCulled = false;
    hang.forEach(([x, y, z, a, s], i) => { for (let k = 0; k < 3; k++) { D0.position.set(x + Math.sin(a + k * 2.1) * .14, y - k * .12 * s, z + Math.cos(a + k * 2.1) * .14); D0.rotation.set(Math.PI + (rn() - .5) * .8, a + k * 2.1, (rn() - .5) * .6); D0.scale.setScalar(s); D0.updateMatrix(); hm.setMatrixAt(i * 3 + k, D0.matrix); } }); scene.add(hm);
    // four olive trees in low white planters: a few leaning stems, a soft silver crown (Ayman: more planting, chic and artistic)
    const OLV = new THREE.MeshStandardMaterial({ color: '#5F6E50', roughness: .95, metalness: 0 }), BARK = new THREE.MeshStandardMaterial({ color: '#6E6358', roughness: 1 }), crownG = new THREE.IcosahedronGeometry(1, 3);
    const olives = [[11.6, ZE + 8.2], [-10.8, ZE + 10.4], [-10.4, ZE + 6], [9.6, ZE + 3.2]];
    olives.forEach(([x, z], k) => {
      const pot = put(new THREE.CylinderGeometry(1.05, .9, .62, 40), GW, x, .31, z); pot.castShadow = pot.receiveShadow = true;
      put(new THREE.CylinderGeometry(.96, .96, .04, 40), new THREE.MeshLambertMaterial({ color: '#5B4A3A' }), x, .625, z);
      const h = 3 + rn() * .8;
      for (let j = 0; j < 3; j++) {
        const a = j * 2.1 + k, lx = Math.cos(a) * .55, lz = Math.sin(a) * .55, st = new THREE.Mesh(new THREE.CylinderGeometry(.05, .1, h, 7), BARK);
        st.position.set(x + lx / 2, .6 + h / 2, z + lz / 2); st.rotation.set(lz * .35, 0, -lx * .35); st.castShadow = true; scene.add(st);
      }
      for (let j = 0; j < 16; j++) {
        const a = rn() * 6.3, r = .2 + rn() * 1.25, c = put(crownG, OLV, x + Math.cos(a) * r, .6 + h + (rn() - .2) * .9, z + Math.sin(a) * r);
        c.scale.set(.42 + rn() * .4, .3 + rn() * .2, .42 + rn() * .4); c.castShadow = true;
      }
      solidRect(x - 1.05, z - 1.05, x + 1.05, z + 1.05);
    });
    // ornamental grasses: soft clumps that sway, wheat tips over green, at the foot of the walls, in the grass islands and round the planters
    const clumps = [];
    const grassAt = (rb, t0, t1, side, every = 5) => { for (let i = Math.round(t0 * rb.n); i <= Math.round(t1 * rb.n); i += every) { const p = rb.pts[i], q = rb.pts[Math.min(rb.n, i + 1)], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1; clumps.push([p.x - dz / l * side * .42, p.z + dx / l * side * .42, .7 + rn() * .5]); } };
    [2, 3, 4, 5].forEach(k => { grassAt(ribs[k], .05, .95, 1); grassAt(ribs[k], .05, .95, -1); });
    grassAt(ribs[0], .05, .7, 1, 6); grassAt(ribs[0], .05, .7, -1, 6); grassAt(ribR, .3, .95, 1, 6); grassAt(ribR, .3, .95, -1, 6);
    isles.forEach(([x, z, a, b]) => { for (let i = 0; i < 6; i++) { const an = rn() * 6.3, r = .3 + rn() * .5; clumps.push([x + Math.cos(an) * a * r, z + Math.sin(an) * b * r, .9 + rn() * .5]); } });
    olives.forEach(([x, z]) => { for (let i = 0; i < 7; i++) { const an = i / 7 * 6.28; clumps.push([x + Math.cos(an) * 1.35, z + Math.sin(an) * 1.35, .6 + rn() * .35]); } });
    const inGarden = ([x, z]) => Math.abs(x) > 1.9 || z < ZE + .5;   // keep the walk to the door clear
    const CL = clumps.filter(inGarden).filter((c, i) => !touch || i % 2 === 0), NB = touch ? 9 : 14;
    const bladeG = new THREE.PlaneGeometry(.045, 1, 1, 5).translate(0, .5, 0); { const P = bladeG.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setX(i, P.getX(i) * (1 - y * .85)); P.setZ(i, y * y * .28); } bladeG.computeVertexNormals(); const Nn = bladeG.attributes.normal; for (let i = 0; i < Nn.count; i++) Nn.setXYZ(i, 0, 1, 0); }   // normals up: both faces lit alike, no dark backs
    const GRASS = new THREE.MeshLambertMaterial({ color: '#FFFFFF', side: THREE.DoubleSide, emissive: '#4A4A34' }); GRASS.userData.t = { value: 0 };   // a little light of its own, so blades in shade don't go black
    GRASS.onBeforeCompile = sh => { sh.uniforms.uT = GRASS.userData.t; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vec4 wp0 = instanceMatrix * vec4(0., 0., 0., 1.); transformed.z += sin(uT * 1.3 + wp0.x * .7 + wp0.z * .5) * position.y * position.y * .12;'); };
    const gm = new THREE.InstancedMesh(bladeG, GRASS, CL.length * NB), gc = new THREE.Color(); gm.frustumCulled = false; gm.castShadow = true;
    CL.forEach(([x, z, h], c) => { for (let j = 0; j < NB; j++) { const a = rn() * 6.3, r = rn() * .16; D0.position.set(x + Math.cos(a) * r, .02, z + Math.sin(a) * r); D0.rotation.set(0, a, 0); D0.rotateX(.08 + rn() * .3); D0.scale.set(1, h * (.7 + rn() * .5), 1); D0.updateMatrix(); const n = c * NB + j; gm.setMatrixAt(n, D0.matrix); gm.setColorAt(n, gc.set(rn() < .55 ? '#8F8F62' : '#B8A57A').offsetHSL(0, (rn() - .5) * .1, (rn() - .5) * .08)); } });
    scene.add(gm);
    // the mark painter
    const cutM = (tex, col) => new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, col: { value: new THREE.Color(col) }, uShow: { value: 0 } }, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D map; uniform vec3 col; uniform float uShow;
        ${GLN}
        void main() {
          if (texture2D(map, vUv).a < .3) discard;
          float e = vUv.y * .7 + fbm(vec2(vUv.x * 15., vUv.y * 1.6)) * .42 + vn(vUv * 34.) * .05;       // long runs, like paint going down a wall
          float r = uShow * 1.32 - .1 - e; if (r < 0.) discard;
          vec3 c = mix(vec3(1., .78, .12), col, smoothstep(0., .07, r));                                 // the wet edge is gold
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`
    });
    // plain clay discs on the ground
    const DISC = worldTex(new THREE.MeshLambertMaterial({ color: '#F6F1E7', emissive: '#FFF3DC', emissiveIntensity: .05 }), limeTex, .3), rimG = (r) => new THREE.TorusGeometry(r, .05, 8, 72);
    [[18.6, CZ, 1.5], [23.4, CZ, 1.15], [28.2, CZ, 1.5]].forEach(([x0, z0, r]) => {
      const [x, z] = M(x0, z0), d = put(new THREE.CircleGeometry(r, 64), DISC, x, .035, z); d.rotation.x = -Math.PI / 2; d.receiveShadow = true;
      put(rimG(r), CAP, x, .04, z).rotation.x = Math.PI / 2; put(rimG(r * .86), new THREE.MeshLambertMaterial({ color: '#CFC5B2' }), x, .0, z).rotation.x = Math.PI / 2;
    });
    // one mark at a time on the tall curve, bent to it
    const MY = 2.45, marks = MK.map((n, i) => {
      const G = new THREE.Group(), a = ASP[n], h = Math.min(2.7, 3.2 / a), w = h * a, ms = [];
      [-1].forEach(sd => [['#F2B705', .06, .04], ['#1E1D1C', .09, 0], ['#1E1D1C', .1, 0]].forEach(([c, off, d]) => {       // on the hollow face, the one turned to the walk
        const g = new THREE.PlaneGeometry(w, h, 48, 1), p = g.attributes.position, rr = FR + sd * (.12 + off);
        for (let k = 0; k < p.count; k++) { const u = FP - sd * (p.getX(k) + d) / rr, [x, z] = M(FX + rr * Math.cos(u), FZ0 + rr * Math.sin(u)); p.setXYZ(k, x, MY + p.getY(k) - d, z); }
        const m = cutM(mk[i], c); ms.push(m); put(g, m, 0, 0, 0, G).frustumCulled = false;
      }));
      G.userData = { ms }; G.visible = false; scene.add(G); return G;
    });
    // petals let go and drift across the court
    const NP = 26, pet = new THREE.InstancedMesh(leafG, Y1, NP); pet.frustumCulled = false; scene.add(pet);
    const sm = x => x * x * (3 - 2 * x), cl = x => Math.min(1, Math.max(0, x)), CYC = 11, IN = 2.6, OUT = 2;
    let cur = -1;
    const pose = s => {
      const k = Math.floor(s / CYC), ph = s - k * CYC, tin = cl(ph / IN), tout = cl((ph - (CYC - OUT)) / OUT);
      if (k % 3 !== cur) { cur = k % 3; marks.forEach((G, i) => G.visible = i === cur); }
      marks[cur].userData.ms.forEach((m, j) => m.uniforms.uShow.value = sm(cl(tin * 1.25 - (j % 3 ? .25 : 0))) * (1 - sm(tout)));   // the gold line goes down first, the ink follows it
      GRASS.userData.t.value = s; flowers.forEach(f => { f.G.rotation.z = Math.sin(s * f.k + f.p) * .06; f.G.rotation.x = Math.cos(s * f.k * .8 + f.p) * .05; f.F.rotation.z = Math.sin(s * .3 + f.p) * .25; });
      for (let i = 0; i < NP; i++) {
        const r1 = (i * .618) % 1, r2 = (i * .377 + .2) % 1, t = (s * (.04 + r2 * .03) + r1) % 1;
        D0.position.set((r2 - .5) * 20 + Math.sin(s * .4 + i * 2) * .6, 4.6 * (1 - t) + .06, ZE + 1 + r1 * 15 + t * 3 + Math.sin(s * .7 + i) * .3);
        D0.rotation.set(s * (.9 + r1) + i, s * (.6 + r2), i); D0.scale.setScalar(.42 * Math.min(1, t * 8, (1 - t) * 8)); D0.updateMatrix(); pet.setMatrixAt(i, D0.matrix);
      }
      pet.instanceMatrix.needsUpdate = true;
    };
    pose(5);
    ticks.push(s => { if (pos.z > -32) pose(s); });
  }

  // 2. in the middle of the hall, up under the ribs: a flock of petals. It wanders, then gathers into a mark, holds it, and lets go
  const pic = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  Promise.all(MK.map(n => pic('img/marks/' + n + '.webp'))).then(ims => {
    const NP = touch ? 1500 : 3200, CZ = -Math.round(L * .5), CYc = 5.35, HH = 3.3;
    let q = 3; const rn = () => (q = (q * 16807) % 2147483647) / 2147483647;
    const homes = ims.map(im => {
      const cw = 260, ch = Math.round(cw * im.height / im.width), c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, cw, ch);
      const d = g.getImageData(0, 0, cw, ch).data, pts = [];
      for (let i = 0; i < cw * ch; i++) if (d[i * 4 + 3] > 140) pts.push(i);
      const sc = Math.min(HH / ch, 4.3 / cw), out = new Float32Array(NP * 2);
      for (let i = 0; i < NP; i++) { const p = pts[Math.floor(rn() * pts.length)]; out[i * 2] = ((p % cw) + rn() - cw / 2) * sc; out[i * 2 + 1] = (ch / 2 - Math.floor(p / cw) - rn()) * sc; }
      return out;
    });
    const sh = new THREE.Shape(); sh.moveTo(0, -.5); sh.bezierCurveTo(.42, -.25, .36, .25, 0, .5); sh.bezierCurveTo(-.36, .25, -.42, -.25, 0, -.5);
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.ShapeGeometry(sh, 5)); g.instanceCount = NP;
    const scat = new Float32Array(NP * 3), rd = new Float32Array(NP), cl = new Float32Array(NP * 3), C = new THREE.Color(), PAL = ['#F2B705', '#F2B705', '#E29C00', '#FFD24A', '#F7E3A1', '#C8372D'];
    for (let i = 0; i < NP; i++) {
      scat[i * 3] = (rn() - .5) * 7.4; scat[i * 3 + 1] = (rn() - .5) * 2.6 + (rn() < .12 ? -1.4 : 0); scat[i * 3 + 2] = (rn() - .5) * 15; rd[i] = rn();
      C.set(PAL[Math.floor(rn() * (rn() < .06 ? 6 : 5))]); cl[i * 3] = C.r; cl[i * 3 + 1] = C.g; cl[i * 3 + 2] = C.b;
    }
    g.setAttribute('aScat', new THREE.InstancedBufferAttribute(scat, 3)); g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rd, 1)); g.setAttribute('aCol', new THREE.InstancedBufferAttribute(cl, 3));
    homes.forEach((h, i) => g.setAttribute('aH' + i, new THREE.InstancedBufferAttribute(h, 2)));
    const U = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uG: { value: 0 }, uM: { value: 0 }, uC: { value: new THREE.Vector3(0, CYc, CZ) } }]);
    const mat = new THREE.ShaderMaterial({
      uniforms: U, fog: true, side: THREE.DoubleSide,
      vertexShader: `
        attribute vec3 aScat, aCol; attribute vec2 aH0, aH1, aH2; attribute float aRnd;
        uniform float uT, uG, uM; uniform vec3 uC; varying vec3 vC;
        #include <fog_pars_vertex>
        mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
        void main() {
          float g = clamp(uG * 1.7 - aRnd * .7, 0., 1.); g = g * g * (3. - 2. * g);
          float r2 = fract(aRnd * 7.31), r3 = fract(aRnd * 13.7);
          vec2 h = uM < .5 ? aH0 : uM < 1.5 ? aH1 : aH2;
          vec3 home = uC + vec3(h, (r2 - .5) * .16);
          vec3 sc = uC + aScat + vec3(sin(uT * .23 + aRnd * 6.283) * 1.1, sin(uT * .31 + r2 * 6.283) * .45, cos(uT * .19 + r3 * 6.283) * 1.6);
          vec3 ctr = mix(sc, home, g) + sin(g * 3.14159) * vec3((r3 - .5) * 1.4, (r2 - .5) * 1.1, (aRnd - .5) * 2.4);
          vec3 lp = position * (.085 + .05 * r2) * mix(1., .62, g); lp.y *= 1.5;
          float spin = aRnd * 6.283 + (1. - g) * uT * (.4 + r2), tum = (1. - g) * (uT * (.8 + r3 * 1.4) + aRnd * 30.) + g * .3 * sin(uT * 1.9 + aRnd * 40.);
          vec3 n = vec3(0., 0., 1.);
          lp.xy = rot(spin) * lp.xy; lp.yz = rot(tum) * lp.yz; n.yz = rot(tum) * n.yz;
          lp.xz = rot(tum * .6) * lp.xz; n.xz = rot(tum * .6) * n.xz;
          vC = aCol * (.62 + .38 * abs(dot(n, normalize(vec3(.25, .8, .55))))) * (.92 + .1 * r3);
          vec4 mvPosition = viewMatrix * vec4(ctr + lp, 1.);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `varying vec3 vC; \n#include <fog_pars_fragment>\n void main() { gl_FragColor = vec4(vC, 1.); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n }`
    });
    const flock = new THREE.Mesh(g, mat); flock.frustumCulled = false; scene.add(flock);
    const CY = 15; let step = -1;
    ticks.push(s => {
      const k = Math.floor(s / CY), ph = s - k * CY;
      if (k !== step) { step = k; U.uM.value = k % 3; }
      U.uT.value = s; U.uG.value = Math.min(1, Math.max(0, (ph - 2) / 3.2)) * (1 - Math.min(1, Math.max(0, (ph - 11.2) / 2.8)));
    });
  }).catch(() => {});


  // the paintings
  const loader = new THREE.TextureLoader();
  const frameMat = new THREE.MeshLambertMaterial({ color: '#FFFFFF' });
  const dropMat = new THREE.MeshBasicMaterial({ map: dropTex, transparent: true, depthWrite: false, opacity: .9 });
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 1 });
  TUNE_M.pool = poolMat; if (REAL) poolMat.color.setScalar(LOOK.real.pool);
  // the wash and the drop sit a few millimetres off the wall: pull them forward in depth so the wall never shows through them in specks (Safari)
  [dropMat, poolMat].forEach(m => { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; });
  if (LOOK) { poolMat.opacity = Math.min(1, LOOK.pool); if (LOOK.pool > 1) { poolMat.blending = THREE.AdditiveBlending; poolMat.opacity = LOOK.pool - 1; } }
  const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, toneMapped: false, opacity: LOOK ? LOOK.glow : .42 });
  const lampG = new THREE.CylinderGeometry(.045, .055, .17, 14).rotateX(Math.PI / 2), lamps = new THREE.InstancedMesh(lampG, DARK, S.works.length);
  const stemG = new THREE.CylinderGeometry(.008, .008, 1, 6).translate(0, .5, 0), stems = new THREE.InstancedMesh(stemG, DARK, S.works.length), D = new THREE.Object3D();
  let loaded = 0;
  const first = Math.min(S.works.length, 12);
  const progress = () => { ui.bar.style.setProperty('--p', Math.min(1, loaded / first).toFixed(3)); if (loaded >= first) root.classList.add('ready'); };
  const queue = [];
  S.works.forEach((w, i) => {
    const g = new THREE.Group();
    g.position.set(w.x, w.y, w.z); g.rotation.y = w.rot;
    const drop = new THREE.Mesh(new THREE.PlaneGeometry((w.w + .1) * 1.62, (w.h + .1) * 1.62), dropMat);
    drop.position.set(.02, -.05, -.03); drop.renderOrder = 2; g.add(drop);
    // its own lamp on the track above, and the light that lamp throws on the wall
    const ceil = w.room == null ? N.h : RM.h, top = Math.min(ceil - w.y - .12, w.h / 2 + 2.6), bot = -w.h / 2 - .75;
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(w.w * 1.12 + 1.15, top - bot), poolMat);
    pool.position.set(0, (top + bot) / 2, -.034); pool.renderOrder = 1; g.add(pool);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(w.w + 1.5, 1.7), glowMat); glow.rotation.x = -Math.PI / 2; glow.position.set(0, .014 - w.y, .95); glow.renderOrder = 1; g.add(glow);
    const nx = Math.sin(w.rot), nz = Math.cos(w.rot), ly = w.y + Math.min(top - .22, w.h / 2 + 2.2);
    D.position.set(w.x + nx * 1.25, ly, w.z + nz * 1.25); D.scale.set(1, 1, 1); D.lookAt(w.x, w.y, w.z); D.updateMatrix(); lamps.setMatrixAt(i, D.matrix);
    D.rotation.set(0, 0, 0); D.scale.set(1, Math.max(.01, ceil - .08 - ly), 1); D.updateMatrix(); stems.setMatrixAt(i, D.matrix);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w.w + .05, w.h + .05, .06), frameMat);
    frame.position.z = -.008; frame.castShadow = true; g.add(frame);
    const mat = new THREE.MeshBasicMaterial({ color: '#E9E6DF', toneMapped: false });
    const canvas = new THREE.Mesh(new THREE.PlaneGeometry(w.w, w.h), mat);
    canvas.position.z = .0235; g.add(canvas);
    const name = w.title || w.ar || '';
    const facts = [w.year, w.med, w.size].filter(Boolean).join(' · ');
    if (name) {  // a small wall label beside the work
      const label = canvasTex(512, 170, (c, cw, ch) => {
        c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, cw, ch);
        const rtl = !w.title; c.direction = rtl ? 'rtl' : 'ltr'; c.textAlign = rtl ? 'right' : 'left'; const x = rtl ? cw - 26 : 26;
        c.fillStyle = '#1C1C1C'; c.font = rtl ? '500 42px Alexandria, Tahoma, sans-serif' : '500 44px "Playfair Display", Georgia, serif'; c.fillText(name, x, 66, cw - 52);
        c.direction = 'ltr'; c.textAlign = 'left';
        c.fillStyle = '#8A8378'; c.font = '500 24px Inter, Arial, sans-serif'; c.fillText('YASSIN' + (w.year ? ' · ' + w.year : ''), 26, 116, cw - 52);
      });
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(.3, .1), new THREE.MeshBasicMaterial({ map: label, toneMapped: false }));
      lab.position.set(w.w / 2 + .3, Math.max(-w.h / 2 + .2, 1.25 - w.y), .003); g.add(lab);
      lab.userData.work = null;
    }
    scene.add(g);
    const it = Object.assign({}, w, { group: g, mat, i, name, facts });
    canvas.userData.work = it; frame.userData.work = it;
    clickables.push(canvas, frame);
    works.push(it);
    queue.push(it);
  });
  scene.add(lamps, stems);
  clickables.push(floorMesh);
  people(S);
  // textures come in a few at a time, nearest first, so a phone is never asked for everything at once
  const big = !touch;
  let active = 0;
  function pump() {
    while (active < 4 && queue.length) {
      queue.sort((p, q) => Math.hypot(p.x - pos.x, p.z - pos.z) - Math.hypot(q.x - pos.x, q.z - pos.z));
      const it = queue.shift(); active++;
      const done = t => { if (t) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); it.mat.map = t; it.mat.color.set('#fff'); it.mat.needsUpdate = true; } loaded++; active--; progress(); pump(); };
      loader.load(PACK ? PACK.s[it.tex] : it.tex + '-s.webp', done, undefined, () => done(null));
    }
  }
  // a packed demo build carries its textures inside a few JSON files instead of one file each
  if (PACK) {
    PACK.s = await (await fetch(PACK.small)).json();
    if (big) (async () => { for (const f of PACK.big) { const m = await (await fetch(f)).json(); works.forEach(w => { if (m[w.tex]) loader.load(m[w.tex], t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; w.mat.map = t; w.mat.needsUpdate = true; }); }); } })();
  }

  // start in the low lobby, looking down the hall at the far wall
  spawn = { x: 0, z: N.lobby + T + 17.6 + 9 };                                    // you arrive in the garden: it is the gate of the museum
  pos.set(spawn.x, EYE, spawn.z); yaw = 0; pitch = 0;
  const at = (new URLSearchParams(location.search).get('at') || window.STUDIO_AT || '').split(',').map(Number);  // ?at=x,z,degrees starts you somewhere else
  if (at.length >= 2 && at.every(isFinite)) { pos.set(at[0], EYE, at[1]); yaw = (at[2] || 0) * Math.PI / 180; pitch = (at[3] || 0) * Math.PI / 180; }
  if (at.length >= 2 && at.every(isFinite) && new URLSearchParams(location.search).get('with')) { const a = pos.clone(); pos.x -= Math.sin(yaw) * 1.8; pos.z -= Math.cos(yaw) * 1.8; if (crosses(a, pos)) pos.copy(a); else yaw += Math.PI; collide(pos); }   // a few steps in front of the friend who invited you, facing them
  if (LOOK && LOOK.dim) { const seen = new Set(); scene.traverse(o => { const m = o.material; if (m && m.emissive && !seen.has(m) && !(m.userData && m.userData.keep)) { seen.add(m); m.emissiveIntensity *= LOOK.dim; } }); }   // in the evening nothing glows by itself but the lamps
  catInit(S);
  window.studioWhere = () => [pos.x.toFixed(2), pos.z.toFixed(2), (yaw * 180 / Math.PI).toFixed(1)].join(',');
  pump(); progress();
}

// ---------- the people in the rooms: Yassin himself, in his cap and a painted galabiya, two or three in the whole museum ----------
const capTex = canvasTex(256, 64, (g, w, h) => {
  g.fillStyle = '#EDE6D6'; g.fillRect(0, 0, w, h);
  const cols = ['#E8762B', '#D6336C', '#2E8B57', '#1B1B1B', '#F2B705'], n = 16, a = w / n;
  g.fillStyle = '#1B1B1B'; g.fillRect(0, 10, w, 50);
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) {
    const y0 = 12 + r * 23, up = (i + r) % 2 === 0;
    g.fillStyle = cols[(i * 2 + r * 3) % cols.length]; g.beginPath();
    if (up) { g.moveTo(i * a, y0 + 22); g.lineTo(i * a + a / 2, y0); g.lineTo(i * a + a, y0 + 22); } else { g.moveTo(i * a, y0); g.lineTo(i * a + a, y0); g.lineTo(i * a + a / 2, y0 + 22); }
    g.closePath(); g.fill();
  }
}, true);
// three galabiyas, each painted like a canvas of his: paint climbing from the hem, a night of stars, sunflowers
const ROBES = [
  { base: '#F3ECDD', line: 'rgba(120,96,60,.10)', trim: '#1B1B1B', dabs: ['#3F7FBF', '#F2B705', '#C8372D', '#1F5C5C', '#E8762B', '#1C1C1C'], kind: 'paint' },
  { base: '#1E2C52', line: 'rgba(255,255,255,.05)', trim: '#F2B705', dabs: ['#F2B705', '#FFF3C4', '#6FA3E0', '#FFFDF8'], kind: 'night' },
  { base: '#D9A21B', line: 'rgba(90,60,0,.10)', trim: '#1B1B1B', dabs: ['#1C1C1C', '#5A3A1E', '#FFFDF8', '#C8372D'], kind: 'flowers' }
];
const robeTex = k => canvasTex(512, 512, (g, w, h) => {
  const R = ROBES[k]; let s = 31 + k * 17; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = R.base; g.fillRect(0, 0, w, h);
  g.strokeStyle = R.line; g.lineWidth = 2; for (let x = 0; x < w; x += 9) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }   // the weave, falling straight
  // the canvas is drawn top = shoulders, bottom = hem; the front of the robe is at both side edges, the back in the middle
  if (R.kind === 'paint') for (let i = 0; i < 330; i++) {
    const up = Math.pow(rnd(), 2.2), y = h - up * h * .62; g.save(); g.translate(rnd() * w, y); g.rotate(-1.57 + (rnd() - .5) * 1.1);
    g.globalAlpha = .55 + rnd() * .45; g.fillStyle = R.dabs[Math.floor(rnd() * R.dabs.length)]; g.beginPath(); g.ellipse(0, 0, 6 + rnd() * 20 * (1 - up * .6), 2 + rnd() * 5, 0, 0, 7); g.fill(); g.restore();
  }
  if (R.kind === 'night') {
    for (let i = 0; i < 9; i++) { const cx = rnd() * w, cy = 90 + rnd() * (h - 150), r0 = 16 + rnd() * 26; g.lineCap = 'round';
      for (let q = 0; q < 26; q++) { const a = q * .62 + rnd(), r = r0 * (.25 + q / 26); g.strokeStyle = R.dabs[q % R.dabs.length]; g.globalAlpha = .5 + rnd() * .5; g.lineWidth = 2.5 + rnd() * 2.5; g.beginPath(); g.arc(cx, cy, r, a, a + .5 + rnd() * .5); g.stroke(); } }
    for (let i = 0; i < 240; i++) { g.save(); g.translate(rnd() * w, rnd() * h); g.rotate((rnd() - .5) * .9); g.globalAlpha = .25 + rnd() * .4; g.fillStyle = i % 3 ? '#31508F' : '#6FA3E0'; g.fillRect(-9, -1.5, 18, 3); g.restore(); }
  }
  if (R.kind === 'flowers') for (let i = 0; i < 13; i++) {
    const cx = (i * 97 + rnd() * 40) % w, cy = h - 40 - rnd() * rnd() * h * .7, r = 15 + rnd() * 17; g.globalAlpha = .92;
    g.strokeStyle = '#3B4A22'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + (rnd() - .5) * 30, (cy + h) / 2, cx + (rnd() - .5) * 16, h); g.stroke();
    for (let q = 0; q < 12; q++) { g.save(); g.translate(cx, cy); g.rotate(q * .5236 + rnd() * .2); g.fillStyle = q % 2 ? '#FFFDF8' : '#1C1C1C'; g.beginPath(); g.ellipse(0, -r * .72, r * .2, r * .46, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = '#5A3A1E'; g.beginPath(); g.arc(cx, cy, r * .36, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  // the opening at the chest: a dark slit with three knots, and the band of triangles from his cap on the collar and down the front
  const cols = ['#E8762B', '#D6336C', '#2E8B57', '#F2B705'];
  [0, w].forEach(x => {
    g.fillStyle = R.trim; g.fillRect(x - 12, 0, 24, 150);
    for (let i = 0; i < 8; i++) { g.fillStyle = cols[i % 4]; g.beginPath(); const y = 6 + i * 18; g.moveTo(x - 10, y + 16); g.lineTo(x, y); g.lineTo(x + 10, y + 16); g.closePath(); g.fill(); }
    g.fillStyle = '#FFFDF8'; [158, 176, 194].forEach(y => { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); });
  });
  g.fillStyle = R.trim; g.fillRect(0, 0, w, 15);
  for (let i = 0; i < 32; i++) { g.fillStyle = cols[i % 4]; g.beginPath(); g.moveTo(i * 16, 15); g.lineTo(i * 16 + 8, 2); g.lineTo(i * 16 + 16, 15); g.closePath(); g.fill(); }
});
const cuffTex = canvasTex(128, 32, (g, w, h) => {
  g.fillStyle = '#1B1B1B'; g.fillRect(0, 0, w, h); const cols = ['#E8762B', '#D6336C', '#2E8B57', '#F2B705'];
  for (let i = 0; i < 8; i++) { g.fillStyle = cols[i % 4]; g.beginPath(); g.moveTo(i * 16, h - 3); g.lineTo(i * 16 + 8, 3); g.lineTo(i * 16 + 16, h - 3); g.closePath(); g.fill(); }
}, true);
function people(S) {
  const N = S.nave, RM = S.room, L = N.len, P = (g, m) => new THREE.Mesh(g, m);
  const skin = new THREE.MeshLambertMaterial({ color: '#C4936A' }), shoe = new THREE.MeshLambertMaterial({ color: '#7A5230' }), capS = new THREE.MeshLambertMaterial({ map: capTex }), capT = new THREE.MeshLambertMaterial({ color: '#EDE6D6' });
  const black = new THREE.MeshLambertMaterial({ color: '#141414' }), hair = new THREE.MeshLambertMaterial({ color: '#8E6A4C' }), cuff = new THREE.MeshLambertMaterial({ map: cuffTex }), woodM = new THREE.MeshLambertMaterial({ color: '#B98A55' }), ferr = new THREE.MeshLambertMaterial({ color: '#C9C9CF' });
  // the robe is one turned shape: shoulders, a long fall, a hem that opens a little above the feet
  const prof = [[.205, .13], [.215, .16], [.2, .5], [.183, .9], [.176, 1.15], [.186, 1.3], [.176, 1.4], [.118, 1.468], [.062, 1.49]].map(p => new THREE.Vector2(p[0], p[1]));
  const gRobe = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(26), 30);
  const gHem = new THREE.TorusGeometry(.207, .011, 6, 30).rotateX(Math.PI / 2);
  const gFoot = new THREE.CylinderGeometry(.05, .045, .22, 8).translate(0, -.69, 0), gShoe = new THREE.SphereGeometry(.07, 12, 8).scale(1, .55, 1.9).translate(0, -.825, .05);
  const gSleeve = new THREE.CylinderGeometry(.064, .098, .5, 14, 1, true).translate(0, -.25, 0), gCuff = new THREE.CylinderGeometry(.099, .1, .045, 14, 1, true).translate(0, -.5, 0), gHand = new THREE.SphereGeometry(.047, 10, 8).translate(0, -.56, 0);
  const gNeck = new THREE.CylinderGeometry(.052, .056, .1, 10), gHead = new THREE.SphereGeometry(.108, 22, 16), gCap = new THREE.CylinderGeometry(.112, .115, .075, 24, 1, true), gCapTop = new THREE.SphereGeometry(.112, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const gLens = new THREE.CylinderGeometry(.034, .034, .012, 16).rotateX(Math.PI / 2), gBridge = new THREE.BoxGeometry(.03, .008, .008), gBeard = new THREE.SphereGeometry(.11, 16, 10, 0, Math.PI * 2, Math.PI * .58, Math.PI * .42);
  const gNose = new THREE.ConeGeometry(.017, .05, 8).rotateX(-.25), gEar = new THREE.SphereGeometry(.024, 8, 6).scale(.5, 1, .8);
  const gStick = new THREE.CylinderGeometry(.007, .009, .3, 6), gFerr = new THREE.CylinderGeometry(.011, .009, .05, 6), gTip = new THREE.ConeGeometry(.02, .08, 8);
  const gPal = new THREE.CylinderGeometry(.15, .15, .012, 24).scale(1.25, 1, .9), gDab = new THREE.SphereGeometry(.022, 8, 6).scale(1, .45, 1);
  const make = k => {
    const R = ROBES[k], robe = new THREE.MeshLambertMaterial({ map: robeTex(k) }), plain = new THREE.MeshLambertMaterial({ color: R.base, side: THREE.DoubleSide }), trim = new THREE.MeshLambertMaterial({ color: R.trim });
    robe.map.wrapS = THREE.RepeatWrapping; robe.map.offset.x = .5;   // the opening sits at the front
    const G = new THREE.Group(), add = (m, x, y, z, par = G) => { m.position.set(x, y, z); par.add(m); return m; };
    // under the robe only the feet show; they step, and the cloth sways with them
    const legs = [-1, 1].map(e => { const lg = new THREE.Group(); lg.position.set(e * .085, .88, 0); G.add(lg); lg.add(P(gFoot, skin), P(gShoe, shoe)); return lg; });
    const body = new THREE.Group(); G.add(body);
    const rb = add(P(gRobe, robe), 0, 0, 0, body); rb.scale.z = .7; rb.rotation.y = Math.PI;
    add(P(gHem, trim), 0, .135, 0, body).scale.z = .7;
    const arms = [-1, 1].map(e => { const a = new THREE.Group(); a.position.set(e * .205, 1.43, 0); a.rotation.z = e * .13; body.add(a); a.add(P(gSleeve, plain), P(gCuff, cuff), P(gHand, skin)); return a; });
    // a brush in the right hand, loaded with the colour of the robe's trim; the first one also carries his palette
    const br = new THREE.Group(); br.position.set(0, -.58, .03); br.rotation.x = 1.25; arms[1].add(br);
    add(P(gStick, woodM), 0, .1, 0, br); add(P(gFerr, ferr), 0, .27, 0, br); add(P(gTip, new THREE.MeshLambertMaterial({ color: R.dabs[1] })), 0, .33, 0, br);
    if (k === 0) { const pl = new THREE.Group(); pl.position.set(.03, -.6, .1); pl.rotation.set(.25, 0, -.2); arms[0].add(pl); add(P(gPal, woodM), 0, 0, 0, pl);
      ['#F2B705', '#C8372D', '#3F7FBF', '#1F5C5C', '#FFFDF8'].forEach((c, i) => add(P(gDab, new THREE.MeshLambertMaterial({ color: c })), Math.cos(i * 1.05 + .4) * .12, .01, Math.sin(i * 1.05 + .4) * .085, pl)); }
    add(P(gNeck, skin), 0, 1.52, 0, body);
    const head = new THREE.Group(); head.position.set(0, 1.655, 0); body.add(head);
    add(P(gHead, skin), 0, 0, 0, head).scale.set(.95, 1.12, 1);
    const bd = add(P(gBeard, hair), 0, -.004, .006, head); bd.scale.set(.97, 1.14, 1.02);
    add(P(gNose, skin), 0, -.012, .108, head); [-1, 1].forEach(e => add(P(gEar, skin), e * .103, .0, -.005, head));
    add(P(gCap, capS), 0, .085, 0, head); add(P(gCapTop, capT), 0, .122, 0, head).scale.y = .32;
    [-1, 1].forEach(e => add(P(gLens, black), e * .043, .018, .1, head)); add(P(gBridge, black), 0, .022, .104, head);
    if (!touch) G.traverse(o => { if (o.isMesh) o.castShadow = true; });
    blob(0, 0, 1, 1, G, .75);
    scene.add(G);
    return { G, legs, arms, head, body, stride: .2 };
  };
  const stopAt = w => { const nx = Math.sin(w.rot), nz = Math.cos(w.rot); return { x: w.x + nx * 1.75, z: w.z + nz * 1.75, face: Math.atan2(-nx, -nz), w }; };
  const routes = [];
  S.rooms.forEach((r, k) => { const st = S.works.filter(w => w.room === k).map(stopAt); if (st.length > 1) routes.push(st); });
  const hall = x => [{ x, z: -9, face: x > 0 ? -Math.PI / 2 : Math.PI / 2 }, { x: x * .8, z: -L * .5, face: x > 0 ? -Math.PI / 2 : Math.PI / 2 }, { x: x * .6, z: -L + 4.2, face: Math.PI }];
  const pick = (touch ? [1] : [1, 6]).map(i => routes[i % routes.length]).filter(Boolean);
  [hall(2.1)].concat([...new Set(pick)]).forEach((route, k) => {
    const n = make(k % ROBES.length); n.route = route; n.i = (k * 3) % route.length; n.dir = k % 2 ? 1 : -1;
    const s0 = route[n.i]; n.x = s0.x; n.z = s0.z; n.ry = s0.face; n.state = 'look'; n.until = 16000 + k * 1700; n.ph = k * 1.7; n.sw = 0;
    n.k = k; n.G.position.set(n.x, 0, n.z); n.G.rotation.y = n.ry; npcs.push(n);
  });
}
function peopleTick(dt, t) {
  for (const n of npcs) {
    const st = n.route[n.i];
    let want = 0;
    if (n.state === 'look') {
      if (t > n.until) { if (n.i + n.dir < 0 || n.i + n.dir >= n.route.length) n.dir = -n.dir; n.i += n.dir; n.state = 'walk'; }
      let d = st.face - n.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); n.ry += d * Math.min(1, dt * 3);
      n.head.rotation.y = Math.sin(t * .0005 + n.ph) * .22; n.head.rotation.x = Math.sin(t * .00031 + n.ph) * .06 - .04;
    } else {
      const dx = st.x - n.x, dz = st.z - n.z, d = Math.hypot(dx, dz), near = Math.hypot(pos.x - n.x, pos.z - n.z) < .95;
      if (d < .06) { n.state = 'look'; n.until = t + 5000 + Math.random() * 7000; }
      else if (!near) {
        const v = Math.min(.85 * dt, d); n.x += dx / d * v; n.z += dz / d * v; want = 1;
        let a = Math.atan2(dx, dz) - n.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); n.ry += a * Math.min(1, dt * 5);
        n.ph += dt * 5.4;
      }
      n.head.rotation.y *= .9; n.head.rotation.x *= .9;
    }
    n.sw += (want - n.sw) * Math.min(1, dt * 6);
    const sw = Math.sin(n.ph) * n.sw;
    const sd = n.stride || .42;
    // he dances: full out where he stands, and with a bounce in his step when he walks. Three figures, eight beats each
    const on = entered && !reduceMotion && music.dance;
    n.dn = (n.dn || 0) + ((on ? (n.state === 'look' ? 1 : .4) : 0) - (n.dn || 0)) * Math.min(1, dt * 3);
    const k = n.dn, b = music.beat(t) + n.k * 8, bp = b * Math.PI, fig = Math.floor(b / 8) % 3, s1 = Math.sin(bp), up = Math.abs(s1);
    const full = n.state === 'look' ? k : 0, lerp = Math.min(1, dt * 9);
    let az = [-.13, .13], ax = [-sw * .34, sw * .34], side = 0, spin = 0, twist = sw * .05;
    if (full > .02) {
      if (fig === 0) { az = [-(2.5 + .3 * Math.sin(bp)), 2.5 + .3 * Math.sin(bp + 1.4)]; ax = [.25 * Math.sin(bp * 2), .25 * Math.sin(bp * 2 + 1)]; }
      else if (fig === 1) { az = [-.55, .55]; ax = [-s1 * .75, s1 * .75]; side = Math.sin(bp / 2) * .17; twist = Math.sin(bp * 2) * .13; }
      else { const u = (b / 8) % 1, e = u * u * (3 - 2 * u); spin = e * Math.PI * 2; az = [-.75, 2.75 + .15 * s1]; ax = [.55, 0]; }
    }
    n.arms.forEach((a, i) => { const rz = [-.13, .13][i]; a.rotation.z += (rz + (az[i] - rz) * full - a.rotation.z) * lerp; a.rotation.x += (ax[i] - a.rotation.x) * lerp; });
    n.legs[0].rotation.x = sw * sd + Math.max(0, s1) * .2 * full; n.legs[1].rotation.x = -sw * sd + Math.max(0, -s1) * .2 * full;
    n.body.position.y = Math.abs(Math.cos(n.ph)) * .014 * n.sw + up * .04 * k; n.body.position.x = s1 * .03 * k;
    n.body.rotation.y = twist * (full > .02 ? full : 1); n.body.rotation.z = s1 * .075 * k;
    n.head.rotation.z = -s1 * .09 * k;
    const cy = Math.cos(n.ry), sy = Math.sin(n.ry);
    n.G.position.set(n.x + cy * side * full, 0, n.z - sy * side * full); n.G.rotation.y = n.ry + spin * (full > .5 ? 1 : 0);
    n.G.visible = !n.off && !(focus && Math.hypot(focus.x - n.x, focus.z - n.z) < 4.5);   // never between you and the painting you opened
    if (!focus && !anim) { const ox = pos.x - n.x, oz = pos.z - n.z, d = Math.hypot(ox, oz); if (d < .55 && d > 1e-4) { pos.x += ox / d * (.55 - d); pos.z += oz / d * (.55 - d); } }
  }
}

// ---------- the museum cat: a black cat with a gold collar who walks ahead of you, stops and looks back as if to say "this way", and takes you from painting to painting ----------
// She walks a small map of the building (the path to the door, the middle of the hall, each doorway, a ring round each bench) so she never goes through a wall.
const cat = { on: false };
function catInit(S) {
  const N = S.nave, RM = S.room, W = N.w, TW = N.t, L = N.len;
  const clear = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, ox = -dz / d * .24, oz = dx / d * .24; return !crosses(a, b) && !crosses({ x: a.x + ox, z: a.z + oz }, { x: b.x + ox, z: b.z + oz }) && !crosses({ x: a.x - ox, z: a.z - oz }, { x: b.x - ox, z: b.z - oz }); };
  const nodes = [], add = (x, z) => { nodes.push({ x, z, e: [] }); return nodes.length - 1; };
  for (let z = spawn.z - 1; z > N.lobby + 1; z -= 3.5) add(0, z);                        // the walk from the gate
  for (let z = N.lobby; z > -L + 2; z -= 3) add(0, z), add(-2.6, z), add(2.6, z);          // the hall
  S.rooms.forEach(r => {
    const s = r.s, rl = r.l || RM.l, rd = r.d || RM.d, zc = r.z0 - rl / 2, xm = s * (W + TW + rd / 2);
    add(s * (W - 1.3), zc); add(s * (W + TW + 1.3), zc); add(s * (W + TW + 1.3), zc + 2.4); add(s * (W + TW + 1.3), zc - 2.4);  // either side of the doorway
    add(xm, zc + 2.7); add(xm, zc - 2.7); add(xm + s * 2.4, zc); add(xm + s * 2.4, zc + 3.6); add(xm + s * 2.4, zc - 3.6);  // round the bench
    if (rl > 14) for (let dz = -rl / 2 + 2.5; dz < rl / 2 - 2; dz += 3.5) add(xm - s * (rd / 2 - 2), zc + dz), add(xm + s * (rd / 2 - 2), zc + dz);   // and down the long galleries
  });
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.z - b.z);
    if (d < 9 && clear(a, b)) { a.e.push([j, d]); b.e.push([i, d]); }
  }
  // the way from a to b: straight if nothing is in between, otherwise through the map
  cat.route = (a, b) => {
    if (clear(a, b)) return [{ x: b.x, z: b.z }];
    const near = p => nodes.map((n, i) => [i, Math.hypot(n.x - p.x, n.z - p.z)]).filter(q => q[1] < 12).sort((p, q) => p[1] - q[1]).filter(q => clear(p, nodes[q[0]])).slice(0, 6);
    const A = near(a), B = near(b); if (!A.length || !B.length) return [{ x: b.x, z: b.z }];
    const dist = new Map(), prev = new Map(), open = new Set(); A.forEach(([i, d]) => { dist.set(i, d); open.add(i); });
    const goal = new Map(B.map(([i, d]) => [i, d])); let best = null, bestD = 1e9;
    while (open.size) {
      let u = -1, du = 1e9; open.forEach(i => { if (dist.get(i) < du) { du = dist.get(i); u = i; } }); open.delete(u);
      if (du >= bestD) break;
      if (goal.has(u) && du + goal.get(u) < bestD) { bestD = du + goal.get(u); best = u; }
      for (const [v, w] of nodes[u].e) { const nd = du + w; if (nd < (dist.has(v) ? dist.get(v) : 1e9)) { dist.set(v, nd); prev.set(v, u); open.add(v); } }
    }
    if (best == null) return [{ x: b.x, z: b.z }];
    const out = [{ x: b.x, z: b.z }]; for (let u = best; u != null; u = prev.get(u)) out.unshift({ x: nodes[u].x, z: nodes[u].z });
    for (let k = out.length - 2; k > 0; k--) if (clear(out[k - 1], out[k + 1])) out.splice(k, 1);    // cut the corners she can
    return out;
  };
  // the tour: gallery by gallery from the door, and round each gallery from its doorway
  cat.stops = [];
  S.rooms.forEach((r, k) => {
    const s = r.s, zm = r.z0 - (r.l || RM.l) / 2, xm = s * (W + TW + (r.d || RM.d) / 2);
    works.filter(w => w.room === k).map(w => ({ w, a: (Math.atan2(w.z - zm, (w.x - xm) * -s) * s + Math.PI * 2) % (Math.PI * 2) })).sort((p, q) => p.a - q.a).forEach(({ w }) => {
      const nx = Math.sin(w.rot), nz = Math.cos(w.rot);
      cat.stops.push({ w, x: w.x + nx * 1.45 - nz * .7, z: w.z + nz * 1.45 + nx * .7, seen: 0 });   // she sits a little to one side, so she is not in your way
    });
  });
  // and last, the clothing gallery: she sits a few steps in front of the turning ring
  S.rooms.forEach(r => { if (r.kind !== 'wear') return; const s = r.s, rd = r.d || RM.d, zm = r.z0 - (r.l || RM.l) / 2, xm = s * (W + TW + rd / 2); cat.stops.push({ w: { x: xm, z: zm }, x: xm - s * 4, z: zm + 1.2, seen: 0 }); });
  works.filter(w => w.room == null).forEach(w => { const nx = Math.sin(w.rot), nz = Math.cos(w.rot); cat.stops.push({ w, x: w.x + nx * 1.45 - nz * .7, z: w.z + nz * 1.45 + nx * .7, seen: 0 }); });

  // she is made of a few soft shapes: long body, small round head, tall ears, thin legs, a tail in a question mark
  const fur = new THREE.MeshStandardMaterial({ color: '#211E22', roughness: .62, metalness: 0 }), gold = new THREE.MeshStandardMaterial({ color: '#E9B10C', roughness: .32, metalness: .55 });
  const eyeM = new THREE.MeshBasicMaterial({ color: '#E7C23E' }), dark = new THREE.MeshBasicMaterial({ color: '#0B0A0B' }), pink = new THREE.MeshLambertMaterial({ color: '#B9787C' });
  const P = (g, m, par, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); par.add(o); return o; };
  const G = new THREE.Group(); G.scale.setScalar(1.25);
  const hips = new THREE.Group(); hips.position.set(0, .2, -.12); G.add(hips);
  P(new THREE.SphereGeometry(1, 22, 14), fur, hips, 0, .01, .14).scale.set(.1, .1, .23);
  P(new THREE.SphereGeometry(1, 16, 12), fur, hips, 0, .02, .27).scale.set(.095, .1, .1);                          // chest
  P(new THREE.SphereGeometry(1, 16, 12), fur, hips, 0, 0, -.02).scale.set(.095, .095, .1);                         // haunches
  const neck = new THREE.Group(); neck.position.set(0, .08, .33); hips.add(neck);
  P(new THREE.CylinderGeometry(.045, .06, .12, 12), fur, neck, 0, .03, 0).rotation.x = .5;
  P(new THREE.TorusGeometry(.052, .011, 8, 20), gold, neck, 0, .0, .01).rotation.x = Math.PI / 2 - .5;            // the collar
  P(new THREE.CylinderGeometry(.018, .018, .005, 14), gold, neck, 0, -.045, .045).rotation.x = Math.PI / 2 - .3;  // its tag
  const head = new THREE.Group(); head.position.set(0, .1, .04); neck.add(head);
  P(new THREE.SphereGeometry(.078, 20, 14), fur, head).scale.set(1.05, .9, 1);
  P(new THREE.SphereGeometry(.04, 12, 8), fur, head, 0, -.025, .06).scale.set(1.15, .8, 1);
  P(new THREE.SphereGeometry(.009, 8, 6), pink, head, 0, -.012, .098);
  const earG = new THREE.ConeGeometry(.034, .075, 4).rotateY(Math.PI / 4);
  [-1, 1].forEach(e => { const ear = P(earG, fur, head, e * .045, .07, -.005); ear.rotation.z = -e * .32; ear.scale.z = .55;
    const eye = P(new THREE.SphereGeometry(.016, 10, 8), eyeM, head, e * .032, .012, .066); eye.scale.z = .5;
    P(new THREE.BoxGeometry(.005, .019, .004), dark, eye, 0, 0, .014); });
  const legG = new THREE.CylinderGeometry(.021, .017, .2, 8).translate(0, -.1, 0), pawG = new THREE.SphereGeometry(.024, 8, 6).scale(1, .6, 1.3).translate(0, -.198, .008);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([e, f]) => { const l = new THREE.Group(); l.position.set(e * .052, .2, f > 0 ? .14 : -.1); P(legG, fur, l); P(pawG, fur, l); G.add(l); l.f = f; return l; });
  const tail = []; let tp = new THREE.Group(); tp.position.set(0, .05, -.1); hips.add(tp);
  const segG = new THREE.CylinderGeometry(.016, .019, .06, 8).rotateX(Math.PI / 2).translate(0, 0, -.03);
  for (let i = 0; i < 8; i++) { P(segG, fur, tp); tail.push(tp); const nx = new THREE.Group(); nx.position.z = -.058; tp.add(nx); tp = nx; }
  blob(0, 0, .45, .7, G, .55);
  // a small "this way" when she stops and looks back at you
  const tag = canvasTex(512, 128, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch); c.font = '500 50px Inter, Arial, sans-serif'; const tx = T('This way'), tw = Math.min(cw - 140, c.measureText(tx).width), bw = tw + 120;
    c.fillStyle = 'rgba(255,253,248,.95)'; c.beginPath(); c.roundRect((cw - bw) / 2, 18, bw, 90, 45); c.fill();
    c.fillStyle = '#1C1C1C'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tx, cw / 2 + 22, 64, cw - 150);
    const px = (cw - bw) / 2 + 42, py = 64; c.fillStyle = '#E9B10C'; c.beginPath(); c.ellipse(px, py + 7, 13, 11, 0, 0, 7); c.fill();          // a paw print
    [[-14, -9], [-5, -16], [5, -16], [14, -9]].forEach(([dx, dy]) => { c.beginPath(); c.ellipse(px + dx, py + dy, 5, 6, 0, 0, 7); c.fill(); });
  });
  const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: tag, transparent: true, depthWrite: false, opacity: 0 })); bubble.scale.set(1.04, .26, 1); bubble.position.y = .86; bubble.renderOrder = 5; G.add(bubble);
  scene.add(G);
  Object.assign(cat, { on: true, G, hips, neck, head, legs, tail, bubble, x: spawn.x + .9, z: spawn.z - 3.4, ry: Math.PI, sit: 1, ph: 0, walk: 0, mode: 'start', path: [], i: 0, wait: 0, said: -1e9, near: 0 });
}
function catTick(dt, t) {
  if (!cat.on) return;
  const c = cat, ux = pos.x, uz = pos.z, du = Math.hypot(ux - c.x, uz - c.z);
  // a painting counts as seen once you have stood by it for a moment, or opened it
  for (const s of c.stops) if (!s.done) { if (focus === s.w) s.done = 1; else if (Math.hypot(ux - s.x, uz - s.z) < 2.6) { s.seen += dt; if (s.seen > 1.6) s.done = 1; } }
  const next = () => { const k = c.stops.findIndex(s => !s.done); return k < 0 ? (c.stops.forEach(s => { s.done = 0; s.seen = 0; }), 0) : k; };
  const go = (x, z, mode) => { c.path = c.route({ x: c.x, z: c.z }, { x, z }); c.mode = mode; c.gx = x; c.gz = z; };
  let speed = 0, look = null, sitting = false;
  if (c.mode === 'start') { sitting = true; look = [ux, uz]; if (entered) { if (du < 8) { c.k = next(); go(c.stops[c.k].x, c.stops[c.k].z, 'lead'); } else go(ux, uz, 'fetch'); } }
  else if (du > 11 && c.mode !== 'fetch') go(ux, uz, 'fetch');                                     // you went off somewhere: she comes to find you
  if (c.mode === 'fetch') {
    if (Math.hypot(c.gx - ux, c.gz - uz) > 2.5) go(ux, uz, 'fetch');
    if (du < 2.2) {                                                                                   // and then leads on from where you are: the nearest painting you have not seen
      let bk = -1, bd = 1e9; c.stops.forEach((s, k) => { if (s.done) return; const d = Math.hypot(s.x - ux, s.z - uz) + (crosses(pos, s) ? 6 : 0); if (d < bd) { bd = d; bk = k; } });
      c.k = bk < 0 ? next() : bk; go(c.stops[c.k].x, c.stops[c.k].z, 'lead');
    } else speed = 3;
  }
  if (c.mode === 'lead') {
    const st = c.stops[c.k];
    if (st.done) { c.k = next(); const s2 = c.stops[c.k]; go(s2.x, s2.z, 'lead'); }
    else if (!c.path.length) {                                                                         // at the painting: she sits, looks up at it, then back at you
      sitting = true; c.wait += dt; look = (c.wait % 6) < 2.6 && du > 1.6 ? [ux, uz] : [st.w.x, st.w.z];
    } else if (du > 4.6) { sitting = du > 6; look = [ux, uz]; c.near = 0; }                            // too far ahead: she stops and waits for you
    else speed = du < 2.2 ? 1.9 : 1.35;
  }
  if (speed && c.path.length) {
    const p = c.path[0], dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
    if (d < .08) { c.path.shift(); if (!c.path.length) c.wait = 0; }
    else { const v = Math.min(d, speed * dt); c.x += dx / d * v; c.z += dz / d * v; let a = Math.atan2(dx, dz) - c.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); c.ry += a * Math.min(1, dt * 7); }
  } else speed = 0;
  if (look && !speed) { let a = Math.atan2(look[0] - c.x, look[1] - c.z) - c.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > .9) c.ry += a * Math.min(1, dt * 2.2); }   // turns her body only when she has to
  // "this way": when she has stopped for you and you are not close yet
  const waiting = c.mode === 'lead' && c.path.length && !speed && du > 4.6, say = waiting && t - c.said > 9000 && !focus;
  if (say) c.said = t; const showing = t - c.said < 3200;
  c.bubble.material.opacity += ((showing ? 1 : 0) - c.bubble.material.opacity) * Math.min(1, dt * 6);
  // the body: walk or trot, sit down, stand up
  c.walk += ((speed ? 1 : 0) - c.walk) * Math.min(1, dt * 8);
  c.sit += ((sitting ? 1 : 0) - c.sit) * Math.min(1, dt * (sitting ? 3 : 6));
  c.ph += dt * (speed > 2 ? 15 : 10.5) * (speed ? 1 : 0);
  const w = c.walk, s = c.sit, sw = Math.sin(c.ph);
  c.hips.rotation.x = -.62 * s; c.hips.position.y = .2 - .08 * s + Math.abs(Math.cos(c.ph)) * .008 * w;
  const chest = .2 - .08 * s + Math.sin(.62 * s) * .27, cz = -.12 + Math.cos(.62 * s) * .27;
  c.legs.forEach((l, i) => {
    const diag = (i === 0 || i === 3) ? 1 : -1;
    if (l.f > 0) { l.position.set(l.position.x, chest, cz); l.scale.y = chest / .2; l.rotation.x = sw * diag * .55 * w; }
    else { l.position.y = .2 - .08 * s; l.rotation.x = sw * diag * .55 * w - 1.25 * s; l.scale.y = 1 - .25 * s; }
  });
  // she looks where she is going, or at you, or up at the painting
  let hy = 0, hx = 0;
  if (look && !speed) { let a = Math.atan2(look[0] - c.x, look[1] - c.z) - c.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); hy = Math.max(-1.3, Math.min(1.3, a)); hx = look === null ? 0 : (c.mode === 'lead' && !c.path.length && look[0] !== ux ? -.45 : -.15); }
  c.head.rotation.y += (hy - c.head.rotation.y) * Math.min(1, dt * 5); c.head.rotation.x += (hx + .62 * s * .6 - c.head.rotation.x) * Math.min(1, dt * 5);
  c.neck.rotation.x = .62 * s * .5;
  // the tail: up like a question mark when she walks, curled round her feet when she sits, always moving a little
  c.tail.forEach((g, i) => { const k = i / 7;
    g.rotation.x = (1 - s) * (i === 0 ? 1.15 : (i < 5 ? .12 : -.32)) + s * (i === 0 ? -1.0 : .05);
    g.rotation.y = (1 - s) * Math.sin(t * .0021 - i * .5) * .1 * (.4 + k) + s * (.36 + Math.sin(t * .0016 - i * .6) * .05 * k) + (sitting && i > 4 ? Math.sin(t * .004) * .12 : 0); });
  c.G.position.set(c.x, 0, c.z); c.G.rotation.y = c.ry;
  c.G.visible = !(focus && Math.hypot(focus.x - c.x, focus.z - c.z) < 1.2);
  if (!focus && !anim && du < .5 && du > 1e-4) { pos.x += (ux - c.x) / du * (.5 - du); pos.z += (uz - c.z) / du * (.5 - du); }   // you cannot walk through her
}

// ---------- other visitors: anyone walking the museum at the same moment, drawn as plain figures (never as Yassin) ----------
const NET = window.YNET || window.STUDIO_NET || null, others = new Map();
const me = { id: Math.random().toString(36).slice(2, 10), c: Math.floor(Math.random() * 6) };
let friendIn = 0;
let netSend = null, lastSent = 0, lastMoved = 0, sentX = 0, sentZ = 0, sentR = 0, liveEl = null;
let vG = null;
// six characters, each a small art-lover: painted jumpers, berets, buns, headphones, a tote bag. None of them looks like Yassin.
const LOOKS = [
  { top: '#F2B705', dab: ['#2F5D9E', '#FFFDF8', '#C8372D'], hair: '#2A211B', skin: '#C9A07C', hat: 'beret', hatC: '#C8372D', bag: 1, shoe: '#FFFDF8', leg: '#2B3A55' },
  { top: '#2F5D9E', dab: ['#F2B705', '#FFFDF8', '#1F5C5C'], hair: '#3B2A1E', skin: '#8D5B3C', hat: 'bob', scarf: '#F2B705', shoe: '#F2B705', leg: '#EDE6D6' },
  { top: '#FFFDF8', dab: ['#C8372D', '#F2B705', '#2F5D9E', '#1F5C5C'], hair: '#17130F', skin: '#E3BE9A', hat: 'bucket', hatC: '#1F5C5C', shoe: '#C8372D', leg: '#3A3D45' },
  { top: '#1F5C5C', dab: ['#F2B705', '#E9A0A0', '#FFFDF8'], hair: '#5B3A22', skin: '#B98562', hat: 'bun', bag: 1, shoe: '#FFFDF8', leg: '#C9B38A' },
  { top: '#C8372D', dab: ['#FFFDF8', '#F2B705', '#1C1C1C'], hair: '#17130F', skin: '#6E4630', hat: 'phones', hatC: '#F2B705', shoe: '#1C1C1C', leg: '#2B3A55' },
  { top: '#E9A0A0', dab: ['#2F5D9E', '#F2B705', '#FFFDF8'], hair: '#241A14', skin: '#D6AC86', hat: 'curls', scarf: '#2F5D9E', shoe: '#2F5D9E', leg: '#EDE6D6' }
];
function visitor(c) {
  if (!vG) vG = {
    leg: new THREE.CylinderGeometry(.082, .062, .78, 12).translate(0, -.39, 0), shoe: new THREE.SphereGeometry(.085, 12, 8).scale(1, .62, 1.75).translate(0, -.8, .055),
    torso: new THREE.CylinderGeometry(.165, .225, .66, 20), arm: new THREE.CylinderGeometry(.062, .05, .56, 10).translate(0, -.28, 0), hand: new THREE.SphereGeometry(.052, 10, 8).translate(0, -.58, 0),
    neck: new THREE.CylinderGeometry(.05, .056, .09, 10), head: new THREE.SphereGeometry(.14, 22, 16), hair: new THREE.SphereGeometry(.148, 22, 12, 0, Math.PI * 2, 0, Math.PI * .5),
    eye: new THREE.SphereGeometry(.016, 8, 6), cheek: new THREE.SphereGeometry(.026, 8, 6).scale(1, .7, .4),
    beret: new THREE.SphereGeometry(.17, 20, 10).scale(1, .32, 1), nub: new THREE.CylinderGeometry(.012, .012, .05, 6),
    bob: new THREE.SphereGeometry(.16, 20, 14, 0, Math.PI * 2, 0, Math.PI * .78), crown: new THREE.CylinderGeometry(.118, .15, .11, 20), brim: new THREE.CylinderGeometry(.215, .23, .018, 24),
    bun: new THREE.SphereGeometry(.07, 12, 10), band: new THREE.TorusGeometry(.152, .014, 8, 24, Math.PI), cup: new THREE.CylinderGeometry(.045, .045, .04, 14).rotateZ(Math.PI / 2),
    curl: new THREE.SphereGeometry(.075, 10, 8), scarf: new THREE.TorusGeometry(.085, .04, 10, 20).rotateX(Math.PI / 2), tail: new THREE.BoxGeometry(.075, .3, .03),
    bag: new THREE.BoxGeometry(.05, .3, .26), strap: new THREE.TorusGeometry(.2, .009, 6, 20, Math.PI).rotateY(Math.PI / 2), dot: new THREE.CylinderGeometry(.06, .06, .006, 16).rotateZ(Math.PI / 2),
    dark: new THREE.MeshBasicMaterial({ color: '#1C1C1C' }), blush: new THREE.MeshBasicMaterial({ color: '#E58B7B', transparent: true, opacity: .55 }), canvas: new THREE.MeshLambertMaterial({ color: '#EFE7D6' }), sun: new THREE.MeshLambertMaterial({ color: '#F2B705' }),
    mats: {}
  };
  const L = LOOKS[((c | 0) % 6 + 6) % 6], P = (g, m) => new THREE.Mesh(g, m), M = col => new THREE.MeshLambertMaterial({ color: col });
  // materials are made once per look: a jumper with brush dabs in the palette, like a canvas someone walked off with
  const m = vG.mats[c % 6] || (vG.mats[c % 6] = {
    top: new THREE.MeshLambertMaterial({ map: canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = L.top; g.fillRect(0, 0, w, h);
      let sd = 7 + (c % 6) * 13; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 46; k++) { g.save(); g.translate(rnd() * w, rnd() * h); g.rotate(rnd() * 3.14); g.globalAlpha = .75 + rnd() * .25; g.fillStyle = L.dab[Math.floor(rnd() * L.dab.length)]; g.beginPath(); g.ellipse(0, 0, 10 + rnd() * 22, 3 + rnd() * 6, 0, 0, 7); g.fill(); g.restore(); }
    }) }),
    sleeve: M(L.top), hair: M(L.hair), skin: M(L.skin), leg: M(L.leg), shoe: M(L.shoe), hat: M(L.hatC || L.hair), scarf: M(L.scarf || L.top)
  });
  const G = new THREE.Group();
  const legs = [-1, 1].map(e => { const l = new THREE.Group(); l.position.set(e * .095, .86, 0); l.add(P(vG.leg, m.leg), P(vG.shoe, m.shoe)); G.add(l); return l; });
  const body = new THREE.Group(); G.add(body);
  const t = P(vG.torso, m.top); t.position.y = 1.16; t.scale.z = .68; body.add(t);
  const arms = [-1, 1].map(e => { const a = new THREE.Group(); a.position.set(e * .215, 1.42, 0); a.rotation.z = e * .1; a.add(P(vG.arm, m.sleeve), P(vG.hand, m.skin)); body.add(a); return a; });
  const nk = P(vG.neck, m.skin); nk.position.y = 1.51; body.add(nk);
  const head = new THREE.Group(); head.position.y = 1.67; body.add(head);
  head.add(P(vG.head, m.skin));
  [-1, 1].forEach(e => { const ey = P(vG.eye, vG.dark); ey.position.set(e * .05, .012, .128); const ch = P(vG.cheek, vG.blush); ch.position.set(e * .078, -.032, .112); head.add(ey, ch); });
  const hr = P(L.hat === 'bob' ? vG.bob : vG.hair, m.hair); hr.position.set(0, .012, L.hat === 'bob' ? -.022 : -.01); if (L.hat === 'bob') hr.rotation.x = .42; head.add(hr);
  if (L.hat === 'beret') { const b = P(vG.beret, m.hat); b.position.set(.03, .135, -.01); b.rotation.z = -.22; const n = P(vG.nub, m.hat); n.position.set(.03, .2, -.01); head.add(b, n); }
  if (L.hat === 'bucket') { const cr = P(vG.crown, m.hat); cr.position.y = .135; const br = P(vG.brim, m.hat); br.position.y = .085; head.add(cr, br); }
  if (L.hat === 'bun') { const b = P(vG.bun, m.hair); b.position.set(0, .17, -.05); head.add(b); }
  if (L.hat === 'phones') { const b = P(vG.band, m.hat); b.position.y = .02; head.add(b); [-1, 1].forEach(e => { const cu = P(vG.cup, m.hat); cu.position.set(e * .15, .0, 0); head.add(cu); }); }
  if (L.hat === 'curls') for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, cu = P(vG.curl, m.hair); cu.position.set(Math.cos(a) * .11, .1 + (k % 2) * .035, Math.sin(a) * .11 - .015); head.add(cu); }
  if (L.scarf) { const sc = P(vG.scarf, m.scarf); sc.position.y = 1.49; sc.scale.z = .8; const tl = P(vG.tail, m.scarf); tl.position.set(.07, 1.33, -.13); tl.rotation.x = .12; body.add(sc, tl); }
  if (L.bag) { const bg = P(vG.bag, vG.canvas); bg.position.set(-.27, 1.0, 0); const st = P(vG.strap, vG.canvas); st.position.set(-.25, 1.24, 0); st.scale.set(1, 1.15, .55); const d = P(vG.dot, vG.sun); d.position.set(-.297, 1.0, 0); body.add(bg, st, d); }
  blob(0, 0, 1, 1, G, .75); scene.add(G);
  return { G, legs, arms, body };
}
function netIn(m) {
  if (!m || m.id === me.id || typeof m.x !== 'number' || typeof m.z !== 'number') return;
  if (m.bye) { const o = others.get(m.id); if (o) { scene.remove(o.G); others.delete(m.id); } return; }
  let o = others.get(m.id);
  if (!o) {
    if (others.size >= 8) return; o = visitor(m.c | 0); o.x = m.x; o.z = m.z; o.ry = m.r || 0; o.ph = 0; o.sw = 0; others.set(m.id, o);
    // the friend who sent the link, or the friend who came through yours, gets a small name over the head
    if (invite && m.id === invite.id) o.G.add(nameTag(invite.by || T('Your friend')));
    else if (m.w === me.id) { o.G.add(nameTag(T('Your friend'))); friendIn = performance.now(); }
  }
  o.tx = Math.max(-40, Math.min(40, m.x)); o.tz = Math.max(-120, Math.min(40, m.z)); o.tr = +m.r || 0; o.seen = performance.now();
}
function netStart() {
  if (NET && NET.url && NET.key) {
    let ws, ref = 0, beat, tries = 0;
    const topic = 'realtime:museum', open = () => {
      ws = new WebSocket(NET.url.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(NET.key) + '&vsn=1.0.0');
      ws.onopen = () => {
        tries = 0;
        ws.send(JSON.stringify({ topic, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }, ref: String(++ref), join_ref: '1' }));
        beat = setInterval(() => ws.readyState === 1 && ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) })), 25000);
      };
      ws.onmessage = e => { try { const m = JSON.parse(e.data); if (m.event === 'broadcast' && m.payload && m.payload.event === 'p') netIn(m.payload.payload); } catch (err) {} };
      ws.onclose = () => { clearInterval(beat); if (++tries < 6) setTimeout(open, 3000 * tries); };
      ws.onerror = () => {};
    };
    open();
    netSend = p => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic, event: 'broadcast', payload: { type: 'broadcast', event: 'p', payload: p }, ref: String(++ref), join_ref: '1' })); };
  } else if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.BroadcastChannel) {
    const bc = new BroadcastChannel('museum'); bc.onmessage = e => netIn(e.data); netSend = p => bc.postMessage(p);   // two tabs on one machine, for testing
  }
  if (netSend) addEventListener('pagehide', () => netSend({ id: me.id, x: 0, z: 0, bye: 1 }));
}
function netTick(dt, t) {
  if (!netSend) return;
  // say where you are: a few times a second while someone else is here and you are moving, otherwise only now and then
  const moved = Math.hypot(pos.x - sentX, pos.z - sentZ) > .04 || Math.abs(yaw - sentR) > .05;
  const gap = others.size && moved ? 240 : others.size ? 1500 : 2500;
  if (entered && t - lastSent > gap) { lastSent = t; sentX = pos.x; sentZ = pos.z; sentR = yaw; const m = { id: me.id, c: me.c, x: +pos.x.toFixed(2), z: +pos.z.toFixed(2), r: +(yaw + Math.PI).toFixed(2) }; if (invite) m.w = invite.id; netSend(m); }
  for (const [id, o] of others) {
    if (t - o.seen > 9000) { scene.remove(o.G); others.delete(id); continue; }
    const dx = o.tx - o.x, dz = o.tz - o.z, d = Math.hypot(dx, dz), k = Math.min(1, dt * 6);
    o.x += dx * k; o.z += dz * k;
    const want = d > .08 ? Math.atan2(dx, dz) : o.tr; let a = want - o.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); o.ry += a * Math.min(1, dt * 7);
    const mv = d > .08 ? 1 : 0; o.sw += (mv - o.sw) * Math.min(1, dt * 6); if (mv) o.ph += dt * 6.5;
    const sw = Math.sin(o.ph) * o.sw;
    o.legs[0].rotation.x = sw * .45; o.legs[1].rotation.x = -sw * .45; o.arms[0].rotation.x = -sw * .36; o.arms[1].rotation.x = sw * .36;
    o.body.position.y = Math.abs(Math.cos(o.ph)) * .014 * o.sw;
    o.G.position.set(o.x, 0, o.z); o.G.rotation.y = o.ry;
    o.G.visible = !(focus && Math.hypot(focus.x - o.x, focus.z - o.z) < 4.5) && Math.hypot(pos.x - o.x, pos.z - o.z) > .45;
  }
  if (frameNo % 30 === 0) {
    if (!liveEl) { liveEl = document.createElement('p'); liveEl.className = 'st-live'; liveEl.setAttribute('aria-live', 'polite'); root.appendChild(liveEl); }
    const n = others.size; liveEl.textContent = friendIn && performance.now() - friendIn < 9000 ? T('Your friend just walked in') : n ? (n === 1 ? T('1 other visitor is here now') : T('{n} other visitors are here now', { n })) : ''; liveEl.classList.toggle('on', !!n);
  }
}

// ---------- movement and collision ----------
const pos = new THREE.Vector3(), vel = new THREE.Vector2();
let yaw = 0, pitch = 0;
const R = .3;
function collide(p) {
  for (let pass = 0; pass < 3; pass++) {
    for (let k = 0; k < COLL.length; k++) {
      const s = COLL[k], ax = s[0], az = s[1], bx = s[2], bz = s[3];
      const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
      let t = L ? ((p.x - ax) * dx + (p.z - az) * dz) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = ax + dx * t, qz = az + dz * t, ox = p.x - qx, oz = p.z - qz, d2 = ox * ox + oz * oz;
      if (d2 < R * R && d2 > 1e-10) { const d = Math.sqrt(d2), push = (R - d) / d; p.x += ox * push; p.z += oz * push; }
    }
  }
}
function crosses(a, b) { // does the straight line a -> b cut a wall?
  for (const s of COLL) {
    const o = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
    if (o(a.x, a.z, b.x, b.z, s[0], s[1]) * o(a.x, a.z, b.x, b.z, s[2], s[3]) < 0 && o(s[0], s[1], s[2], s[3], a.x, a.z) * o(s[0], s[1], s[2], s[3], b.x, b.z) < 0) return true;
  }
  return false;
}

const keys = {};
let stick = { x: 0, y: 0 }, walkTo = null, focus = null, anim = null, entered = false;

addEventListener('keydown', e => {
  if (busy() || e.target.closest('input,textarea,select')) return;
  keys[e.code] = true;
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { e.preventDefault(); if (focus) unfocus(); walkTo = null; }
  if (focus && e.code === 'KeyN') step(1);
  if (focus && e.code === 'KeyP') step(-1);
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const busy = () => document.documentElement.classList.contains('pv-open') || !entered;

// ---------- looking: pointer lock on desktop, drag anywhere as a fallback, right thumb on phones ----------
const cv = renderer.domElement;
let locked = false;
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === cv;
  root.classList.toggle('locked', locked);
});
document.addEventListener('mousemove', e => {
  if (!locked || busy()) return;
  yaw -= e.movementX * .0022; pitch -= e.movementY * .0022; clampPitch();
});
const clampPitch = () => { pitch = Math.max(-1.2, Math.min(1.2, pitch)); };
function lock() { if (!touch && cv.requestPointerLock) { try { const r = cv.requestPointerLock(); r && r.catch && r.catch(() => {}); } catch (e) {} } }
ui.lockBtn && ui.lockBtn.addEventListener('click', () => { if (focus) unfocus(); lock(); });

const ptrs = new Map();
let joyId = null, joy0 = null;
cv.addEventListener('pointerdown', e => {
  if (busy()) return;
  cv.setPointerCapture(e.pointerId);
  const p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), moved: 0, kind: 'look' };
  if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .45 && joyId === null) {
    p.kind = 'joy'; joyId = e.pointerId; joy0 = { x: e.clientX, y: e.clientY };
    ui.stick.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; ui.stick.classList.add('on'); ui.stick.style.setProperty('--kx', '0px'); ui.stick.style.setProperty('--ky', '0px');
    walkTo = null; if (focus) unfocus();
  }
  ptrs.set(e.pointerId, p);
});
cv.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId);
  if (!p) { if (!touch && !locked) hover(e); return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  p.moved += Math.abs(dx) + Math.abs(dy);
  if (p.kind === 'joy') {
    let kx = e.clientX - joy0.x, ky = e.clientY - joy0.y; const l = Math.hypot(kx, ky), M = 52;
    if (l > M) { kx *= M / l; ky *= M / l; }
    ui.stick.style.setProperty('--kx', kx + 'px'); ui.stick.style.setProperty('--ky', ky + 'px');
    stick.x = kx / M; stick.y = ky / M;
  } else if (!locked && p.moved > 6) {
    if (focus) unfocus();
    const k = e.pointerType === 'mouse' ? .0032 : .0048;
    yaw += dx * k; pitch += dy * k; clampPitch();   // drag the room: it follows the finger
    root.classList.add('dragging');
  }
});
function endPtr(e) {
  const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
  root.classList.remove('dragging');
  if (p.kind === 'joy') { joyId = null; stick.x = stick.y = 0; ui.stick.classList.remove('on'); return; }
  if (e.type === 'pointerup' && p.moved < 8 && performance.now() - p.t < 500) tap(e.clientX, e.clientY);
}
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('click', () => { if (locked) { const h = pick(innerWidth / 2, innerHeight / 2); if (h && h.work) { document.exitPointerLock(); open(h.work); } else if (h && h.music) { document.exitPointerLock(); music.show(); } else if (h && h.wear && wear) { document.exitPointerLock(); wear.open(h.wear); } } });

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera); ray.far = 30;
  const h = ray.intersectObjects(clickables, false)[0];
  if (!h) return null;
  return { work: h.object.userData.work, music: h.object.userData.music, wear: h.object.userData.wear, point: h.point, floor: h.object === floorMesh };
}
function hover(e) {
  const h = pick(e.clientX, e.clientY);
  root.classList.toggle('over', !!(h && (h.work || h.music || h.wear)));
}
function tap(x, y) {
  if (locked) return;
  const h = pick(x, y); if (!h) return;
  if (h.work) return open(h.work);
  if (h.music) return music.show();
  if (h.wear && wear) { if (focus) unfocus(); return wear.open(h.wear); }
  if (h.floor) {
    if (focus) unfocus();
    const t = new THREE.Vector3(h.point.x, EYE, h.point.z);
    walkTo = t; marker.position.set(h.point.x, .01, h.point.z); marker.material.opacity = .9;
  }
}
const marker = new THREE.Mesh(new THREE.RingGeometry(.14, .2, 40), new THREE.MeshBasicMaterial({ color: '#F2B705', transparent: true, opacity: 0, depthWrite: false }));
marker.rotation.x = -Math.PI / 2; scene.add(marker);

// ---------- looking closer at a painting ----------
function viewFor(w) {
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), th = tv * camera.aspect;
  const card = ui.card.hidden ? 230 : ui.card.offsetHeight + 34;
  const f = Math.min(.45, card / innerHeight), top = 96 / innerHeight;  // screen share under the card and under the menu
  const d = Math.max(w.h / ((2 - 2 * f - 2 * top) * tv * .9), w.w / (2 * th * .88), .7);
  const n = new THREE.Vector3(Math.sin(w.rot), 0, Math.cos(w.rot));
  const p = new THREE.Vector3(w.x, w.y - (f - top) * d * tv, w.z).addScaledVector(n, d);  // a little low, so the painting sits above the card
  return { p, yaw: Math.atan2(n.x, n.z), pitch: 0 };
}
const tween = (to, ms) => { anim = { from: { p: pos.clone(), yaw, pitch }, to, t0: performance.now(), ms: reduceMotion ? 1 : ms }; };
function open(w) {
  music.hide(); wear && wear.close(); focus = w; walkTo = null;
  if (locked) document.exitPointerLock();
  ui.title.textContent = w.name || T('Untitled'); ui.title.dir = 'auto'; ui.cat.textContent = CATS[w.cat] || T('Gallery') + ' ' + (w.room + 1); ui.facts.textContent = w.facts || T('Original painting'); ui.card.hidden = false;
  const sb = document.getElementById('stSnap'); if (sb) sb.hidden = !window.YShare || (window.STUDIO_NOSHARE || []).includes(w.id);
  const v = viewFor(w);
  let dy = v.yaw - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); v.yaw = yaw + dy;
  tween(v, 1100);
  requestAnimationFrame(() => ui.card.classList.add('on'));
  root.classList.add('focused');
  if (!w.full && !PACK) { w.full = true; new THREE.TextureLoader().load(w.tex + '.webp', t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const old = w.mat.map; w.mat.map = t; w.mat.needsUpdate = true; old && old.dispose(); }); }
}
function unfocus() {
  if (!focus) return;
  // step back to where you can walk again
  const n = new THREE.Vector3(Math.sin(focus.rot), 0, Math.cos(focus.rot));
  const p = new THREE.Vector3(focus.x, EYE, focus.z).addScaledVector(n, Math.max(1.2, pos.distanceTo(new THREE.Vector3(focus.x, pos.y, focus.z))));
  collide(p);
  focus = null; anim = null; ui.card.classList.remove('on'); root.classList.remove('focused');
  tween({ p: new THREE.Vector3(p.x, EYE, p.z), yaw, pitch: 0 }, 500);
  setTimeout(() => { if (!focus) ui.card.hidden = true; }, 400);
}
const step = d => open(works[(focus.i + d + works.length) % works.length]);
ui.prev.onclick = () => step(-1);
ui.next.onclick = () => step(1);
ui.back.onclick = () => unfocus();
ui.tour.onclick = () => { if (!entered) start(); open(focus ? works[(focus.i + 1) % works.length] : nearest()); };
ui.ask.onclick = () => { if (focus && window.studioPv) { window.studioPv(focus.id); if (PACK) document.getElementById('pvImg').src = PACK.s[focus.tex]; } };

// ---------- a souvenir: you, from behind, standing in front of the painting, on a card with your visitor number ----------
const SH = window.YShare, NOSHARE = new Set(window.STUDIO_NOSHARE || []);
const snapBtn = document.getElementById('stSnap'), inviteBtn = document.getElementById('stInvite');
function visitorNo() {
  let n = 0; try { n = +localStorage.getItem('yassin-visitor') || 0; } catch (e) {}
  if (n || !NET || !NET.url) return Promise.resolve(n);
  return fetch(NET.url + '/rest/v1/museum_visitors?select=id', { method: 'POST', headers: { apikey: NET.key, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: '{}' })
    .then(r => r.ok ? r.json() : []).then(r => { n = r && r[0] && r[0].id || 0; try { if (n) localStorage.setItem('yassin-visitor', n); } catch (e) {} return n; }).catch(() => 0);
}
function photo(w) {
  const PW = 1080, PH = 1215, n = new THREE.Vector3(Math.sin(w.rot), 0, Math.cos(w.rot)), s = new THREE.Vector3(n.z, 0, -n.x);
  // you stand a step to the side, looking at the painting; anyone walking near it at that moment stands in the picture with you
  const side = w.w / 2 + .42, slots = [side, -side, side + .64, -side - .64], put = [];
  const stand = (G, k, parts) => {
    const lat = slots[k], x = w.x + n.x * (1.15 + (k > 1 ? .12 : 0)) + s.x * lat, z = w.z + n.z * (1.15 + (k > 1 ? .12 : 0)) + s.z * lat;
    put.push({ G, p: G.position.clone(), r: G.rotation.y, v: G.visible, parts, pose: parts.legs.concat(parts.arms).map(q => q.rotation.x) });
    G.position.set(x, 0, z); G.rotation.y = Math.atan2(w.x + s.x * lat * .25 - x, w.z + s.z * lat * .25 - z); G.visible = true;
    parts.legs.forEach(q => { q.rotation.x = 0; }); parts.arms.forEach((q, i) => { q.rotation.x = i ? -.05 : .08; });
    return lat;
  };
  const fig = visitor(me.c); let lo = -w.w / 2, hi = w.w / 2, k = 0;
  const ext = lat => { lo = Math.min(lo, lat - .3); hi = Math.max(hi, lat + .3); };
  ext(stand(fig.G, k++, fig));
  const hid = [];
  for (const o of others.values()) {
    if (k < slots.length && Math.hypot(o.x - w.x, o.z - w.z) < 6 && !crosses(new THREE.Vector3(o.x, 0, o.z), new THREE.Vector3(w.x + n.x * .5, 0, w.z + n.z * .5))) ext(stand(o.G, k++, o));
    else if (o.G.visible) { o.G.visible = false; hid.push(o.G); }
  }
  const top = w.y + w.h / 2 + .45, midX = (lo + hi) / 2, needV = Math.max(top, 2.3) / 2 + .1, needH = (hi - lo) / 2 + .35;
  const cam = new THREE.PerspectiveCamera(50, PW / PH, .05, 600), from = new THREE.Vector3(w.x + n.x * .15, 1.5, w.z + n.z * .15), feet = new THREE.Vector3(w.x + n.x * 1.15 + s.x * side, 0, w.z + n.z * 1.15 + s.z * side);
  const at = d => new THREE.Vector3(w.x + n.x * d + s.x * (midX + (k > 1 ? 0 : side * .42 - d * .16)), 1.5, w.z + n.z * d + s.z * (midX + (k > 1 ? 0 : side * .42 - d * .16)));
  let d = Math.max(needV, needH / cam.aspect) / Math.tan(THREE.MathUtils.degToRad(21)), p;
  for (let q = 0; q < 14; q++) { p = at(d); if (!crosses(from, p) && !crosses(feet, p)) break; d *= .86; }   // stay inside the room
  d = Math.max(d - .25, 1.7); p = at(d);
  cam.fov = Math.min(96, Math.max(36, 2 * THREE.MathUtils.radToDeg(Math.atan(Math.max(needV / d, needH / cam.aspect / d, (needV + .12) / Math.max(.6, d - 1.15)))) + 3));
  cam.position.copy(p); cam.lookAt(w.x + s.x * (k > 1 ? midX : side * .42), needV - .1, w.z + s.z * (k > 1 ? midX : side * .42)); cam.updateProjectionMatrix();
  npcs.forEach(q => { if (q.G.visible && Math.hypot(q.x - w.x, q.z - w.z) < d + 2) { q.G.visible = false; hid.push(q.G); } });
  renderer.setPixelRatio(1); renderer.setSize(PW, PH, false); renderer.render(scene, cam);
  const c = document.createElement('canvas'); c.width = PW; c.height = PH; c.getContext('2d').drawImage(renderer.domElement, 0, 0);
  hid.forEach(g => { g.visible = true; });
  put.forEach(o => { o.G.position.copy(o.p); o.G.rotation.y = o.r; o.G.visible = o.v; o.parts.legs.concat(o.parts.arms).forEach((q, i) => { q.rotation.x = o.pose[i]; }); });
  scene.remove(fig.G);
  renderer.setPixelRatio(PR); resize(); renderer.render(scene, camera);
  c.friends = k - 1;
  return c;
}
if (snapBtn) snapBtn.onclick = () => {
  const w = focus; if (!w || !SH) return;
  snapBtn.disabled = true;
  Promise.all([visitorNo(), SH.ready()]).then(([no]) => {
    snapBtn.disabled = false; if (focus !== w) return;
    const art = photo(w), title = w.title || T('a painting'), day = fmtDate(new Date());
    SH.open({
      title: T('A souvenir from <em>the museum.</em>'), lede: T('That is you, in front of the painting you stopped at. Keep it, or send it to someone who should see this place.'),
      kicker: T('The museum'), art, fit: 'cover',
      head: [{ t: T('I walked through') }, { t: T('the museum.'), i: 1 }],
      sub: n => { const who = n || (art.friends ? T('Me') : T('One visitor')); return T('{who}, in front of “{title}”.', { who: art.friends ? T(art.friends > 1 ? '{who} and friends' : '{who} and a friend', { who }) : who, title }); },
      facts: n => [[T('Admit one'), n || T('Visitor')], no ? [T('Visitor no.'), String(no).padStart(5, '0')] : null, [T('Date'), day]],
      foot: T('Come and walk in.'),
      url: () => new URL('studio.html?w=' + encodeURIComponent(w.id), location.href).href,
      text: () => T('I walked through YASSIN\'s museum and stopped at "{title}". Come and see it.', { title }),
      file: 'yassin-museum.png'
    });
  });
};
// ---------- walk it together: a link that drops a friend beside you ----------
const invite = (() => { const q = new URLSearchParams(location.search), id = (q.get('with') || '').replace(/[^a-z0-9]/g, '').slice(0, 10); return id ? { id, by: SH ? SH.safeName(q.get('by')) : '' } : null; })();
if (invite) {
  const k = ui.intro.querySelector('.kicker'), h = ui.intro.querySelector('h1'), l = ui.intro.querySelector('.lede');
  if (k) k.textContent = T('You are invited');
  if (h) h.innerHTML = T('<small>Come inside,</small>Walk it <em>together.</em>');
  if (l) l.textContent = T('{name} is inside the museum right now. Walk in and you will find them near where you start.', { name: invite.by || T('Your friend') });
}
const inviteNow = () => {
  if (!SH) return;
  if (locked) document.exitPointerLock();
  const deg = Math.round(yaw * 180 / Math.PI);
  SH.open({
    title: T('Walk it <em>together.</em>'), lede: T('Send this link to a friend. If they open it while you are still inside, they walk in right beside you and you see each other.'),
    go: T('Send the link'),
    url: n => new URL(`studio.html?at=${pos.x.toFixed(1)},${pos.z.toFixed(1)},${deg}&with=${me.id}${n ? '&by=' + encodeURIComponent(n) : ''}`, location.href).href,
    text: n => n ? T('{name} is inside YASSIN\'s museum right now. Come and walk through it with me.', { name: n }) : T('I am inside YASSIN\'s museum right now. Come and walk through it with me.')
  });
};
if (inviteBtn) inviteBtn.onclick = inviteNow;
const inviteIntro = document.getElementById('stInvite0'); if (inviteIntro) inviteIntro.onclick = inviteNow;
function nameTag(text) {
  const t = canvasTex(512, 128, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch); c.font = '500 52px Inter, Arial, sans-serif'; const tw = Math.min(cw - 60, c.measureText(text).width), bw = tw + 60;
    c.fillStyle = 'rgba(255,253,248,.94)'; c.beginPath(); c.roundRect((cw - bw) / 2, 20, bw, 88, 44); c.fill();
    c.fillStyle = '#1C1C1C'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, cw / 2, 66, cw - 60);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp.scale.set(1.1, .275, 1); sp.position.y = 2.08; return sp;
}
function nearest() {
  let best = works[0], bd = 1e9;
  works.forEach(w => { const d = Math.hypot(w.x - pos.x, w.z - pos.z) + (crosses(pos, w) ? 4 : 0); if (d < bd) { bd = d; best = w; } });
  return best;
}

// ---------- music: it starts when you walk in, one button on screen turns it off, and the gramophone by the door is where you choose ----------
// Every piece is a free-licence recording played from Wikimedia Commons; the gramophone's card shows and links the credit.
const WM = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/', WF = 'https://commons.wikimedia.org/wiki/File:';
const wm = (h, f) => WM + h + '/' + f + '/' + f + '.mp3';
const JH = 'John Harrison, violin · CC BY-SA 4.0', P8 = 'Beethoven%2C_Sonata_No._8_in_C_Minor_Pathetique%2C_Op._13_-_';
const TRACKS = [
  { t: 'Spring, The Four Seasons', by: 'Vivaldi', bpm: 104, cr: JH, f: 'Vivaldi_-_Four_Seasons_1_Spring_mvt_1_Allegro_-_John_Harrison_violin.oga', h: 'f/ff' },
  { t: 'Symphony No. 5, first movement', by: 'Beethoven', bpm: 108, cr: 'Public domain recording', f: 'Ludwig_van_Beethoven_-_Symphonie_5_c-moll_-_1._Allegro_con_brio.ogg', h: '5/5b' },
  { t: 'Autumn, The Four Seasons', by: 'Vivaldi', bpm: 100, cr: JH, f: 'Vivaldi_-_Four_Seasons_3_Autumn_mvt_1_Allegro_-_John_Harrison_violin.oga', h: '0/0f' },
  { t: 'Pathétique Sonata, slow movement', by: 'Beethoven', bpm: 80, cr: 'Public domain recording', f: P8 + 'II._Adagio_cantabile.ogg', h: '6/63' },
  { t: 'Winter, The Four Seasons', by: 'Vivaldi', bpm: 100, cr: JH, f: 'Vivaldi_-_Four_Seasons_4_Winter_mvt_1_Allegro_non_molto_-_John_Harrison_violin.oga', h: '2/2a' },
  { t: 'Moonlight Sonata, first movement', by: 'Beethoven', bpm: 84, cr: 'Bernd Krueger, piano · CC BY-SA 2.0 DE', f: 'Beethoven_Moonlight_1st_movement.ogg', h: 'e/eb' },
  { t: 'Summer storm, The Four Seasons', by: 'Vivaldi', bpm: 112, cr: JH, f: 'Vivaldi_-_Four_Seasons_2_Summer_mvt_3_Presto_-_John_Harrison_violin.oga', h: 'f/fa' },
  { t: 'Pathétique Sonata, rondo', by: 'Beethoven', bpm: 104, cr: 'Public domain recording', f: P8 + 'III._Rondo_-_Allegro.ogg', h: '8/87' }
];
const music = {
  el: null, i: 0, fails: 0, open: false,
  btn: document.getElementById('stMusic'), box: document.getElementById('stPlayer'), list: document.getElementById('stTracks'),
  on() { try { return localStorage.getItem('yassin-music') !== 'off'; } catch (e) { return true; } },
  get dance() { return this.on(); },
  get tr() { return TRACKS[this.i]; },
  sounding() { return this.on(); },
  beat(t) { const a = this.el; return (a && !a.paused && a.readyState > 2 && a.currentTime > 0 ? a.currentTime : t / 1000) * this.tr.bpm / 60; },
  label() {
    const on = this.on(), tr = this.tr;
    if (this.btn) { this.btn.textContent = on ? T('Music on') : T('Music off'); this.btn.setAttribute('aria-pressed', on); this.btn.classList.toggle('off', !on); }
    if (juke) juke.show(tr);
    if (!this.box) return;
    this.box.querySelector('#stTrack').textContent = T(tr.t);
    this.box.querySelector('#stBy').textContent = T(tr.by);
    const c = this.box.querySelector('#stCredit'); c.textContent = T(tr.cr); c.href = WF + tr.f;
    if (this.list) [...this.list.children].forEach((li, k) => li.firstChild.setAttribute('aria-current', k === this.i && on ? 'true' : 'false'));
  },
  stop() { if (this.el) this.el.pause(); },
  play() {
    this.label(); if (!this.on() || !entered) return;
    if (!this.el) {
      const a = this.el = new Audio(); a.volume = .42; a.preload = 'auto';
      a.addEventListener('ended', () => this.next(1));
      a.addEventListener('error', () => this.skip());
      a.addEventListener('playing', () => { this.fails = 0; });
    }
    const src = wm(this.tr.h, this.tr.f);
    if (this.el.src !== src) this.el.src = src;
    this.el.play().catch(() => {});
  },
  skip() { if (++this.fails < TRACKS.length) this.next(1); },   // a track that will not load: try the next one, once round
  next(d) { this.i = (this.i + d + TRACKS.length) % TRACKS.length; this.play(); },
  pick(k) { this.fails = 0; this.i = k; if (!this.on()) { try { localStorage.setItem('yassin-music', 'on'); } catch (e) {} } this.play(); },
  toggle() { try { localStorage.setItem('yassin-music', this.on() ? 'off' : 'on'); } catch (e) {} if (this.on()) this.play(); else { this.stop(); this.label(); } },
  show() {
    if (!this.box || !juke) return;
    if (focus) unfocus();
    this.open = true; walkTo = null; this.box.hidden = false; requestAnimationFrame(() => this.box.classList.add('on')); root.classList.add('listening');
    const v = juke.view(); let dy = v.yaw - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); v.yaw = yaw + dy; tween(v, 900);
    this.label();
  },
  hide() {
    if (!this.open) return;
    this.open = false; this.box.classList.remove('on'); root.classList.remove('listening');
    setTimeout(() => { if (!this.open) this.box.hidden = true; }, 400);
  }
};
if (music.list) TRACKS.forEach((tr, k) => {
  const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button';
  const n = document.createElement('b'); n.textContent = T(tr.t); n.dir = 'auto';
  const by = document.createElement('span'); by.textContent = T(tr.by);
  b.append(n, by); b.addEventListener('click', () => music.pick(k)); li.appendChild(b); music.list.appendChild(li);
});
music.label();
if (music.btn) music.btn.addEventListener('click', () => music.toggle());
if (music.box) {
  music.box.querySelector('#stMNext').addEventListener('click', () => { music.fails = 0; music.next(1); });
  music.box.querySelector('#stMPrev').addEventListener('click', () => { music.fails = 0; music.next(-1); });
  music.box.querySelector('#stMClose').addEventListener('click', () => music.hide());
}
addEventListener('keydown', e => { if (e.code === 'Escape' && music.open) music.hide(); });
document.addEventListener('visibilitychange', () => { if (!entered) return; if (document.hidden) music.stop(); else music.play(); });

// ---------- start ----------
function start() {
  entered = true; music.play(); root.classList.add('in'); ui.intro.setAttribute('aria-hidden', 'true');
  if (!touch) lock();
  setTimeout(() => root.classList.add('hinted'), 6000);
}
ui.enter.addEventListener('click', start);

// depth for the real-stone look: soft light bounced from all round (an environment), and on computers a soft shade where surfaces meet (ambient occlusion)
let fx = null;
if (REAL) import('./three/fx.module.min.js').then(X => {
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new X.RoomEnvironment(), .04).texture; scene.environmentIntensity = LOOK.real.env; pm.dispose();
  if (touch || (LOOK.real.ao <= 0 && !window.STUDIO_TUNER)) return;   // Ayman turned the corner shade off (13 Dec); the editor keeps it so he can bring it back
  const composer = new X.EffectComposer(renderer), ao = new X.GTAOPass(scene, camera, root.clientWidth, root.clientHeight);
  ao.updateGtaoMaterial({ radius: .9, distanceExponent: 1.6, thickness: 1.4, scale: 1, distanceFallOff: 1 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 }); ao.blendIntensity = LOOK.real.ao;
  composer.addPass(new X.RenderPass(scene, camera)); composer.addPass(ao); composer.addPass(new X.OutputPass());
  // see-through things (the light washes, floor glows, soft shadow blobs, labels as sprites) must not darken what is behind them
  let hide = [];
  const collect = () => { hide = []; scene.traverse(o => { const m = o.material; if (o.isSprite || o.isPoints || o.isLine || (m && (m.transparent || m.depthWrite === false))) hide.push(o); }); };
  ao.overrideVisibility = () => { hide.forEach(o => { o.userData.v = o.visible; o.visible = false; }); };
  ao.restoreVisibility = () => { hide.forEach(o => { o.visible = o.userData.v; }); };
  fx = { composer, ao, collect }; collect(); resize();
}).catch(e => console.warn('fx', e));
function resize() {
  const w = root.clientWidth, h = root.clientHeight;
  renderer.setSize(w, h, false);
  if (fx) { fx.composer.setPixelRatio(PR); fx.composer.setSize(w, h); }
  camera.aspect = w / h; camera.fov = w < h ? 78 : 68; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- the loop ----------
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
let last = performance.now(), bob = 0, prevT = 0, sharpening = 0;
// on a computer, the paintings near you are swapped for their sharper copies, two at a time
function sharpen() {
  if (touch || PACK || window.STUDIO_NOSHARP || sharpening >= 2 || quality > 1) return;
  let best = null, bd = 13;
  for (const w of works) { if (w.full || !w.mat.map) continue; const d = Math.hypot(w.x - pos.x, w.z - pos.z); if (d < bd) { bd = d; best = w; } }
  if (!best) return;
  best.full = true; sharpening++;
  new THREE.TextureLoader().load(best.tex + '.webp', tx => { tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const old = best.mat.map; best.mat.map = tx; best.mat.needsUpdate = true; old && old.dispose(); sharpening--; }, undefined, () => { sharpening--; });
}
function frame(t) {
  if (music.open && !anim && juke && juke.far()) music.hide();
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  if (document.hidden) return;
  if (anim) {
    const k = Math.min(1, (t - anim.t0) / anim.ms), e = ease(k);
    pos.lerpVectors(anim.from.p, anim.to.p, e);
    yaw = anim.from.yaw + (anim.to.yaw - anim.from.yaw) * e;
    pitch = anim.from.pitch + (anim.to.pitch - anim.from.pitch) * e;
    if (k >= 1) anim = null;
  } else if (entered && !busy() && !focus) {
    // input -> wish direction in camera space
    let f = 0, s = 0;
    if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1;
    if (keys.KeyD) s += 1; if (keys.KeyA) s -= 1;
    if (keys.ArrowLeft) yaw += dt * 1.8; if (keys.ArrowRight) yaw -= dt * 1.8;
    f -= stick.y; s += stick.x;
    if (walkTo) {
      const dx = walkTo.x - pos.x, dz = walkTo.z - pos.z, d = Math.hypot(dx, dz);
      if (d < .12) { walkTo = null; }
      else {
        const want = Math.atan2(-dx, -dz); let dyaw = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
        yaw += dyaw * Math.min(1, dt * 4);
        const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
        const sp = Math.min(1, d / .6);
        f = (dx * fx + dz * fz) / d * sp; s = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d * sp;
      }
    }
    const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
    const speed = (keys.ShiftLeft || keys.ShiftRight ? 5 : 2.6) * (walkTo ? 1.15 : 1);
    const wx = (-Math.sin(yaw) * f + Math.cos(yaw) * s) * speed, wz = (-Math.cos(yaw) * f - Math.sin(yaw) * s) * speed;
    vel.x += (wx - vel.x) * Math.min(1, dt * 10); vel.y += (wz - vel.y) * Math.min(1, dt * 10);
    const before = pos.clone();
    pos.x += vel.x * dt; pos.z += vel.y * dt;
    collide(pos);
    if (walkTo && pos.distanceTo(before) < speed * dt * .15 && l > .2) walkTo = null; // blocked
    const moving = Math.hypot(vel.x, vel.y);
    bob += moving * dt * 6.5;
    pos.y = EYE + (reduceMotion ? 0 : Math.sin(bob) * .018 * Math.min(1, moving / 2.6));
    if (moving > .3 && !root.classList.contains('hinted')) root.classList.add('hinted');
  }
  if (logoTick) logoTick(t);
  peopleTick(dt, t);
  catTick(dt, t);
  netTick(dt, t);
  if (wear) wear.tick(dt, t, pos, yaw, Math.hypot(vel.x, vel.y), !!focus);
  frameNo++;
  if (frameNo < 4 || frameNo === 90 || (shadowEvery && frameNo % shadowEvery === 0)) renderer.shadowMap.needsUpdate = true;
  if (frameNo % 20 === 0) sharpen();
  // if the machine is struggling, give up sharpness before smoothness
  if (entered && frameNo > 120) {
    slow = (t - prevT) > 36 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 90 && quality < 2) {
      quality++; slow = 0;
      if (quality === 1) { PR = Math.min(PR, 1); shadowEvery = shadowEvery ? 8 : 0; }
      else { PR = .75; shadowEvery = 0; npcs.forEach((n, i) => { if (i > 1) { n.G.visible = false; n.off = true; } }); }
      renderer.setPixelRatio(PR); resize();
    }
  }
  prevT = t;
  marker.material.opacity *= walkTo ? .985 : .85;
  camera.position.copy(pos);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  if (wear) wear.cam(pos, yaw, pitch);
  if (locked) {
    const h = pick(innerWidth / 2, innerHeight / 2);
    root.classList.toggle('aiming', !!(h && (h.work || h.wear)));
  }
  if (fx && quality === 0) { if (frameNo % 120 === 1) fx.collect(); fx.composer.render(); } else renderer.render(scene, camera);
}

build().then(() => {
  requestAnimationFrame(frame); netStart();
  // the clothing gallery: the pieces on the turning ring, the mirror, and trying a piece on
  if (wearAt && !PACK && (window.STUDIO_WEAR || []).length) import('./wear.js').then(m => {
    wear = m.default({
      THREE, scene, camera, renderer, room: wearAt, items: window.STUDIO_WEAR, clickables, blob, canvasTex, visitor, crosses, look: me.c, touch, reduceMotion, root, T,
      go: (p, y, pt) => { walkTo = null; if (focus) unfocus(); let d = y - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); tween({ p: new THREE.Vector3(p.x, EYE, p.z), yaw: yaw + d, pitch: pt }, 1200); },
      unlock: () => { if (locked) document.exitPointerLock(); }
    });
  }).catch(e => console.warn(e));
  if (window.STUDIO_TUNER) window.studioTune = { THREE, scene, renderer, sun, hemi, mats: TUNE_M, S: TUNE_M.S, get fx() { return fx; },
    view: () => ({ x: +pos.x.toFixed(2), z: +pos.z.toFixed(2), deg: Math.round(yaw * 180 / Math.PI), pitch: Math.round(pitch * 180 / Math.PI) }),
    go: (x, z, deg, p) => { pos.set(x, EYE, z); yaw = deg * Math.PI / 180; pitch = (p || 0) * Math.PI / 180; vel.set(0, 0); } };
  // a painting link (studio.html?w=the-whale) takes you straight to it
  const q = new URLSearchParams(location.search).get('w'), k = works.findIndex(w => w.id === q || w.id === 'w-' + q);
  if (k >= 0) { start(); open(works[k]); }
}).catch(err => { console.error(err); root.classList.add('nogl'); });
