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

// ---------- renderer ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
} catch (e) {
  root.classList.add('nogl'); throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.6 : 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
root.prepend(renderer.domElement);
renderer.domElement.setAttribute('aria-label', 'A 3D walk through the studio');

const scene = new THREE.Scene();
const BG = new THREE.Color('#F7F5F0');
scene.background = BG;
scene.fog = new THREE.Fog(BG, 24, 95);
const camera = new THREE.PerspectiveCamera(70, 1, .05, 140);
const EYE = 1.6;

scene.add(new THREE.HemisphereLight('#ffffff', '#e9e6df', 2.75));
const sun = new THREE.DirectionalLight('#ffffff', .8); sun.position.set(2.5, 9, 4); scene.add(sun);
const fill = new THREE.DirectionalLight('#ffffff', .3); fill.position.set(-5, 4, -3); scene.add(fill);

// ---------- textures drawn in code ----------
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
// pale stone floor: 1.6 m slabs with a fine joint and a little grain
const stone = canvasTex(512, 512, (g, w, h) => {
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#F1EFEA'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '150,145,135'},${.05 + rnd() * .09})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
  g.strokeStyle = 'rgba(120,115,105,.28)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
}, true);
// soft shade that sits where a wall meets the floor, and behind a hanging work
const edgeTex = canvasTex(8, 64, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(70,64,56,.2)'); l.addColorStop(1, 'rgba(70,64,56,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
const dropTex = canvasTex(256, 256, (g, w, h) => { g.shadowColor = 'rgba(50,44,36,.5)'; g.shadowBlur = 34; g.fillStyle = 'rgba(50,44,36,.5)'; g.fillRect(52, 52, w - 104, h - 104); });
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
const CATS = { egypt: 'Ancient Egypt', people: 'People', places: 'Places', flowers: 'Flowers', animals: 'Animals', dreams: 'Dreams', stories: 'Stories' };
let floorMesh, COLL = [], spawn, logoTick = null;
const PACK = window.STUDIO_PACK || null;
const WHITE = new THREE.MeshLambertMaterial({ color: '#FFFFFF', emissive: '#34322E' });
const SOFFIT = new THREE.MeshBasicMaterial({ color: '#F1EFEA' });
const LIGHT = new THREE.MeshBasicMaterial({ color: '#FFFFFF', fog: false });
const edgeMat = new THREE.MeshBasicMaterial({ map: edgeTex, transparent: true, depthWrite: false });

function box(x0, x1, y0, y1, z0, z1, mat = WHITE, solid = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); scene.add(m);
  if (solid && y0 < 1.5) {
    const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(z0, z1), d = Math.max(z0, z1);
    COLL.push([a, c, b, c], [b, c, b, d], [b, d, a, d], [a, d, a, c]);
  }
  return m;
}
// shade on the floor along the foot of a wall: from (x0,z0) to (x1,z1), spreading towards (nx,nz)
function foot(x0, z0, x1, z1, nx, nz, d = 1.1) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, .006, z0, x1, .006, z1, x1 + nx * d, .006, z1 + nz * d, x0 + nx * d, .006, z0 + nz * d], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const m = new THREE.Mesh(g, edgeMat); m.material.side = THREE.DoubleSide; m.renderOrder = 1; scene.add(m);
}
// a doorway that narrows towards the top, cut in a wall that runs along z at x = xw..xw+t
function portalWall(x0, x1, zA, zB, H, doors, bw, tw, dh) {
  // doors: list of z centres; solid runs between them
  let z = zA; const dir = zB < zA ? -1 : 1;
  doors.slice().sort((p, q) => dir * (p - q)).forEach(c => {
    box(x0, x1, 0, H, z, c - dir * bw / 2);
    box(x0, x1, dh, H, c - dir * bw / 2, c + dir * bw / 2, WHITE, false);
    [-1, 1].forEach(sd => {  // the two leaning jambs
      const zb = c + sd * bw / 2, zt = c + sd * tw / 2, v = [];
      [x0, x1].forEach(x => v.push([x, 0, zb], [x, dh, zb], [x, dh, zt]));
      const P = [], T = (i, j, k) => P.push(...v[i], ...v[j], ...v[k]);
      T(0, 1, 2); T(3, 5, 4); T(0, 2, 5); T(0, 5, 3); T(1, 4, 5); T(1, 5, 2);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, WHITE); m.material.side = THREE.DoubleSide; scene.add(m);
    });
    z = c + dir * bw / 2;
  });
  box(x0, x1, 0, H, z, zB);
}

async function build() {
  const S = await (await fetch('studio/scene.json')).json();
  try { await Promise.all([document.fonts.load('500 46px "Playfair Display"'), document.fonts.load('500 26px Inter'), document.fonts.load('500 40px Alexandria')]); } catch (e) {}
  const N = S.nave, RM = S.room, W = N.w, T = N.t, L = N.len, X1 = W + T + RM.d;
  WHITE.side = THREE.FrontSide;

  // floor: one sheet of pale stone under everything
  const fw = (X1 + 2) * 2, fl = L + N.lobby + 4;
  const fg = new THREE.PlaneGeometry(fw, fl); stone.repeat.set(fw / 1.6, fl / 1.6);
  floorMesh = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ map: stone, color: '#E6E3DD' }));
  floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.set(0, 0, (N.lobby - L) / 2); scene.add(floorMesh);

  // the great hall: two long walls with leaning doorways into the galleries, and the end wall
  [-1, 1].forEach(s => {
    const doors = S.rooms.filter(r => r.s === s).map(r => r.z0 - RM.l / 2);
    portalWall(s * W, s * (W + T), N.lobby, -L, N.h, doors, 4.2, 2.9, 4.9);
    foot(s * W, N.lobby, s * W, -L, -s, 0);
  });
  const end = box(-W - T, W + T, 0, N.h, -L - T, -L, new THREE.MeshLambertMaterial({ map: triTex, emissive: '#34322E' }));
  triTex.repeat.set(2, 1.8); foot(-W, -L, W, -L, 0, 1, 1.6);
  box(-W - T, W + T, 0, N.h, N.lobby, N.lobby + T);                     // the wall behind you as you come in
  box(-W, W, 3.7, N.h, -.35, 0, WHITE, false);                           // the lobby is low, then the hall opens up
  box(-W, W, 3.7, 3.95, 0, N.lobby, SOFFIT, false);
  // hall ceiling: a sheet of daylight behind deep white fins
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, L), LIGHT); sky.rotation.x = Math.PI / 2; sky.position.set(0, N.h, -L / 2); scene.add(sky);
  const finGeo = new THREE.BoxGeometry(W * 2, 1.5, .14), fins = new THREE.InstancedMesh(finGeo, new THREE.MeshLambertMaterial({ color: '#ECE9E2' }), Math.floor(L / 1.6));
  const M4 = new THREE.Matrix4(); for (let i = 0; i < fins.count; i++) { M4.makeTranslation(0, N.h - .75, -.8 - i * 1.6); fins.setMatrixAt(i, M4); } scene.add(fins);

  // the galleries
  const bench = new THREE.MeshLambertMaterial({ color: '#EFECE6' });
  S.rooms.forEach(r => {
    const s = r.s, xa = s * (W + T), xb = s * X1, za = r.z0, zb = r.z0 - RM.l;
    box(xb, xb + s * T, 0, RM.h, za + T, zb - T);                         // back wall
    box(xa, xb, 0, RM.h, za, za + T); box(xa, xb, 0, RM.h, zb - T, zb);   // side walls
    foot(xb, za, xb, zb, -s, 0); foot(xa, za, xb, za, 0, -1); foot(xa, zb, xb, zb, 0, 1); foot(xa, za, xa, zb, s, 0, .8);
    const cg = new THREE.PlaneGeometry(RM.d, RM.l), c = new THREE.Mesh(cg, SOFFIT);
    c.rotation.x = Math.PI / 2; c.position.set((xa + xb) / 2, RM.h, (za + zb) / 2); scene.add(c);
    const lg = new THREE.Mesh(new THREE.PlaneGeometry(RM.d - 3, RM.l - 3), LIGHT); lg.rotation.x = Math.PI / 2; lg.position.set((xa + xb) / 2, RM.h - .01, (za + zb) / 2); scene.add(lg);
    box((xa + xb) / 2 - .35, (xa + xb) / 2 + .35, 0, .46, (za + zb) / 2 - 1.4, (za + zb) / 2 + 1.4, bench);  // a stone bench
  });

  // the far wall: Yassin's three hand-drawn marks, each drawing itself, one after the other
  fetch('marks.json').then(r => r.json()).then(M => {
    const SZ = 1024, cvs = document.createElement('canvas'); cvs.width = cvs.height = SZ;
    const g = cvs.getContext('2d'), tex = new THREE.CanvasTexture(cvs); tex.colorSpace = THREE.SRGBColorSpace;
    const marks = ['IMG_1002', 'IMG_1003', 'IMG_1004'].filter(k => M[k]).map(k => ({ w: M[k].w, h: M[k].h, paths: M[k].paths.map(d => new Path2D(d)) }));
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
    plane.position.set(0, 4.6, -L + .014); scene.add(plane);
    const DRAW = 2600, HOLD = 2400, FADE = 700, ALL = DRAW + HOLD + FADE;
    let lastDraw = -1;
    logoTick = t => {
      if (pos.z > -L + 60 && Math.abs(pos.x) > W) return;            // not in sight from inside a far gallery
      if (t - lastDraw < 45) return; lastDraw = t;
      const k = Math.floor(t / ALL) % marks.length, m = marks[k], u = t % ALL;
      const q = reduceMotion ? 1 : Math.min(1, u / DRAW), n = Math.ceil(q * m.paths.length);
      const sc = Math.min(SZ / m.w, SZ / m.h) * .92;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, SZ, SZ);
      g.globalAlpha = reduceMotion ? 1 : u > DRAW + HOLD ? 1 - (u - DRAW - HOLD) / FADE : 1;
      g.setTransform(sc, 0, 0, sc, (SZ - m.w * sc) / 2, (SZ - m.h * sc) / 2);
      const all = new Path2D(); for (let i = 0; i < n; i++) all.addPath(m.paths[i]);
      g.fillStyle = '#26241F'; g.fill(all, 'evenodd');
      tex.needsUpdate = true;
    };
  }).catch(() => {});

  // the paintings
  const loader = new THREE.TextureLoader();
  const frameMat = new THREE.MeshLambertMaterial({ color: '#FFFFFF' });
  const dropMat = new THREE.MeshBasicMaterial({ map: dropTex, transparent: true, depthWrite: false, opacity: .6 });
  let loaded = 0;
  const first = Math.min(S.works.length, 24);
  const progress = () => { ui.bar.style.setProperty('--p', Math.min(1, loaded / first).toFixed(3)); if (loaded >= first) root.classList.add('ready'); };
  const queue = [];
  S.works.forEach((w, i) => {
    const g = new THREE.Group();
    g.position.set(w.x, w.y, w.z); g.rotation.y = w.rot;
    const drop = new THREE.Mesh(new THREE.PlaneGeometry((w.w + .1) * 1.62, (w.h + .1) * 1.62), dropMat);
    drop.position.set(.02, -.05, -.03); drop.renderOrder = 1; g.add(drop);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w.w + .05, w.h + .05, .06), frameMat);
    frame.position.z = -.008; g.add(frame);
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
  clickables.push(floorMesh);
  // textures come in a few at a time, nearest first, so a phone is never asked for everything at once
  const big = !touch;
  let active = 0;
  function pump() {
    while (active < 4 && queue.length) {
      queue.sort((p, q) => Math.hypot(p.x - pos.x, p.z - pos.z) - Math.hypot(q.x - pos.x, q.z - pos.z));
      const it = queue.shift(); active++;
      const done = t => { if (t) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); it.mat.map = t; it.mat.color.set('#fff'); it.mat.needsUpdate = true; } loaded++; active--; progress(); pump(); };
      loader.load(PACK ? PACK.s[it.tex] : it.tex + (big ? '' : '-s') + '.webp', done, undefined, () => done(null));
    }
  }
  // a packed demo build carries its textures inside a few JSON files instead of one file each
  if (PACK) {
    PACK.s = await (await fetch(PACK.small)).json();
    if (big) (async () => { for (const f of PACK.big) { const m = await (await fetch(f)).json(); works.forEach(w => { if (m[w.tex]) loader.load(m[w.tex], t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; w.mat.map = t; w.mat.needsUpdate = true; }); }); } })();
  }

  // start in the low lobby, looking down the hall at the far wall
  spawn = { x: 0, z: N.lobby - 3.2 };
  pos.set(spawn.x, EYE, spawn.z); yaw = 0; pitch = 0;
  const at = (new URLSearchParams(location.search).get('at') || '').split(',').map(Number);  // ?at=x,z,degrees starts you somewhere else
  if (at.length >= 2 && at.every(isFinite)) { pos.set(at[0], EYE, at[1]); yaw = (at[2] || 0) * Math.PI / 180; }
  pump(); progress();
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
cv.addEventListener('click', () => { if (locked) { const h = pick(innerWidth / 2, innerHeight / 2); if (h && h.work) { document.exitPointerLock(); open(h.work); } } });

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera); ray.far = 30;
  const h = ray.intersectObjects(clickables, false)[0];
  if (!h) return null;
  return { work: h.object.userData.work, point: h.point, floor: h.object === floorMesh };
}
function hover(e) {
  const h = pick(e.clientX, e.clientY);
  root.classList.toggle('over', !!(h && h.work));
}
function tap(x, y) {
  if (locked) return;
  const h = pick(x, y); if (!h) return;
  if (h.work) return open(h.work);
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
  focus = w; walkTo = null;
  if (locked) document.exitPointerLock();
  ui.title.textContent = w.name || 'Untitled'; ui.title.dir = 'auto'; ui.cat.textContent = CATS[w.cat] || 'Gallery ' + (w.room + 1); ui.facts.textContent = w.facts || 'Original painting'; ui.card.hidden = false;
  const v = viewFor(w);
  let dy = v.yaw - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); v.yaw = yaw + dy;
  tween(v, 1100);
  requestAnimationFrame(() => ui.card.classList.add('on'));
  root.classList.add('focused');
  if (touch && !w.full && !PACK) { w.full = true; new THREE.TextureLoader().load(w.tex + '.webp', t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const old = w.mat.map; w.mat.map = t; w.mat.needsUpdate = true; old && old.dispose(); }); }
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
function nearest() {
  let best = works[0], bd = 1e9;
  works.forEach(w => { const d = Math.hypot(w.x - pos.x, w.z - pos.z) + (crosses(pos, w) ? 4 : 0); if (d < bd) { bd = d; best = w; } });
  return best;
}

// ---------- start ----------
function start() {
  entered = true; root.classList.add('in'); ui.intro.setAttribute('aria-hidden', 'true');
  if (!touch) lock();
  setTimeout(() => root.classList.add('hinted'), 6000);
}
ui.enter.addEventListener('click', start);

function resize() {
  const w = root.clientWidth, h = root.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w < h ? 78 : 68; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- the loop ----------
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
let last = performance.now(), bob = 0;
function frame(t) {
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
  marker.material.opacity *= walkTo ? .985 : .85;
  camera.position.copy(pos);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  if (locked) {
    const h = pick(innerWidth / 2, innerHeight / 2);
    root.classList.toggle('aiming', !!(h && h.work));
  }
  renderer.render(scene, camera);
}

build().then(() => {
  requestAnimationFrame(frame);
  // a painting link (studio.html?w=the-whale) takes you straight to it
  const q = new URLSearchParams(location.search).get('w'), k = works.findIndex(w => w.id === 'w-' + q);
  if (k >= 0) { start(); open(works[k]); }
}).catch(err => { console.error(err); root.classList.add('nogl'); });
