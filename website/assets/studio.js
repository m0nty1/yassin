/* the studio: Yassin's real room, scanned with an iPhone, with the paintings on its walls.
   walk with WASD or the left thumb, look with the mouse or the right thumb, open a painting by clicking or tapping it */
import * as THREE from './three/three.module.min.js';

const root = document.getElementById('studio');
const ui = {
  intro: document.getElementById('stIntro'), enter: document.getElementById('stEnter'), bar: document.getElementById('stBar'),
  card: document.getElementById('stCard'), title: document.getElementById('stTitle'), cat: document.getElementById('stCat'),
  ask: document.getElementById('stAsk'), prev: document.getElementById('stPrev'), next: document.getElementById('stNext'), back: document.getElementById('stBack'),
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
const BG = new THREE.Color('#FAF7F0');
scene.background = BG;
scene.fog = new THREE.Fog(BG, 9, 26);
const camera = new THREE.PerspectiveCamera(70, 1, .05, 60);
const EYE = 1.6;

scene.add(new THREE.HemisphereLight('#ffffff', '#efe4d2', 2.9));
const sun = new THREE.DirectionalLight('#fff4e2', .75); sun.position.set(3, 8, 2); scene.add(sun);
const fill = new THREE.DirectionalLight('#eef2f7', .35); fill.position.set(-4, 5, -6); scene.add(fill);

// ---------- textures drawn in code ----------
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
// warm oak planks, 18 cm wide, 1 texture = 1.44 m x 2.4 m
const planks = canvasTex(512, 1024, (g, w, h) => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pw = w / 8;
  for (let i = 0; i < 8; i++) {
    let y = -rnd() * h;
    while (y < h) {
      const len = h * (.35 + rnd() * .5), l = 62 + rnd() * 9;
      g.fillStyle = `hsl(${30 + rnd() * 5},${34 + rnd() * 8}%,${l}%)`; g.fillRect(i * pw, y, pw, len);
      g.globalAlpha = .08; g.strokeStyle = '#5a3d22';
      for (let k = 0; k < 9; k++) { g.beginPath(); const x = i * pw + rnd() * pw; g.moveTo(x, y); g.bezierCurveTo(x + rnd() * 8 - 4, y + len * .3, x + rnd() * 8 - 4, y + len * .7, x + rnd() * 6 - 3, y + len); g.stroke(); }
      g.globalAlpha = .35; g.fillStyle = '#6b4a2c'; g.fillRect(i * pw, y, pw, 2);
      g.globalAlpha = 1; y += len;
    }
    g.fillStyle = 'rgba(80,55,30,.4)'; g.fillRect(i * pw, 0, 1.5, h);
  }
}, true);
const glowTex = canvasTex(256, 256, (g, w, h) => {
  const r = g.createRadialGradient(w / 2, h * .38, 0, w / 2, h * .5, w * .5);
  r.addColorStop(0, 'rgba(255,236,200,.55)'); r.addColorStop(.45, 'rgba(255,230,190,.22)'); r.addColorStop(1, 'rgba(255,230,190,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
});
const shadowTex = canvasTex(128, 128, (g, w, h) => {
  const r = g.createRadialGradient(w / 2, h / 2, w * .18, w / 2, h / 2, w * .5);
  r.addColorStop(0, 'rgba(40,30,20,.42)'); r.addColorStop(1, 'rgba(40,30,20,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
});

// ---------- the room ----------
function soupGeo(s, uvFn) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
  g.setIndex(s.idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  if (uvFn) {
    const p = ng.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { const [u, v] = uvFn(p.getX(i), p.getY(i), p.getZ(i)); uv[i * 2] = u; uv[i * 2 + 1] = v; }
    ng.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  return ng;
}

const works = [], clickables = [];
let floorMesh, COLL = [], spawn;

async function build() {
  const S = await (await fetch('studio/scene.json')).json();
  COLL = S.coll;
  // floor: oak planks laid along the main room
  const FA = .245, ca = Math.cos(FA), sa = Math.sin(FA);
  const floorGeo = soupGeo(S.floor, (x, y, z) => [(x * ca - z * sa) / 1.44, (x * sa + z * ca) / 2.4]);
  floorMesh = new THREE.Mesh(floorGeo, new THREE.MeshLambertMaterial({ map: planks, side: THREE.DoubleSide }));
  floorMesh.name = 'floor'; scene.add(floorMesh);
  const ceil = new THREE.Mesh(floorGeo.clone(), new THREE.MeshBasicMaterial({ color: '#EDE8DF', side: THREE.DoubleSide }));
  ceil.position.y = S.ceil; scene.add(ceil);
  // walls in warm white
  scene.add(new THREE.Mesh(soupGeo(S.walls), new THREE.MeshLambertMaterial({ color: '#F3EEE4' })));
  // windows glow with daylight
  scene.add(new THREE.Mesh(soupGeo(S.windows), new THREE.MeshBasicMaterial({ color: '#EEF3F6', fog: false })));
  // closed doors in wood; open doors stay open
  const doorMat = new THREE.MeshLambertMaterial({ color: '#8C6B4E' });
  S.doors.filter(d => !d.open).forEach(d => scene.add(new THREE.Mesh(soupGeo(d), doorMat)));
  // the furniture, as the scan measured it
  const FM = { Sofa: '#C9B9A2', Table: '#A9825C', Chair: '#3B3731', Storage: '#E6DFD1', Bed: '#ECE5D8', Television: '#232323' };
  const mats = {};
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  S.furniture.forEach(f => {
    const mat = mats[f.cat] || (mats[f.cat] = new THREE.MeshLambertMaterial({ color: FM[f.cat] || '#D8D0C2' }));
    const m = new THREE.Mesh(new THREE.BoxGeometry(...f.s), mat);
    const a = f.ax, M = new THREE.Matrix4().set(a[0], a[3], a[6], f.c[0], a[1], a[4], a[7], f.c[1], a[2], a[5], a[8], f.c[2], 0, 0, 0, 1);
    m.applyMatrix4(M); scene.add(m);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(f.s[0] * 1.5, f.s[2] * 1.5), shadowMat);
    sh.rotation.x = -Math.PI / 2; sh.rotation.z = Math.atan2(-a[2], a[0]); sh.position.set(f.c[0], .004, f.c[2]); sh.renderOrder = 1; scene.add(sh);
  });

  // the paintings
  const loader = new THREE.TextureLoader();
  const frameMat = new THREE.MeshLambertMaterial({ color: '#1E1B18' });
  const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  let loaded = 0;
  const total = S.works.length;
  const progress = () => { ui.bar.style.setProperty('--p', (loaded / total).toFixed(3)); if (loaded >= total) root.classList.add('ready'); };
  S.works.forEach((w, i) => {
    const g = new THREE.Group();
    g.position.set(w.x, w.y, w.z); g.rotation.y = w.rot;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(w.w * 2 + .6, w.h * 2 + .6), glowMat);
    glow.position.set(0, .18, -.025); g.add(glow);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w.w + .07, w.h + .07, .045), frameMat);
    frame.position.z = -.012; g.add(frame);
    const mat = new THREE.MeshBasicMaterial({ color: '#ddd', toneMapped: false });
    const canvas = new THREE.Mesh(new THREE.PlaneGeometry(w.w, w.h), mat);
    canvas.position.z = .0115; g.add(canvas);
    loader.load(w.tex + (touch ? '-s' : '') + '.webp', t => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      mat.map = t; mat.color.set('#fff'); mat.needsUpdate = true; loaded++; progress();
    }, undefined, () => { loaded++; progress(); });
    // a small wall label beside the painting
    const label = canvasTex(512, 160, (c, cw, ch) => {
      c.fillStyle = '#FFFDF8'; c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#1C1C1C'; c.font = '500 46px "Playfair Display", Georgia, serif'; c.fillText(w.title, 28, 66, cw - 56);
      c.fillStyle = '#6B645A'; c.font = '500 26px Inter, Arial, sans-serif'; c.fillText('YASSIN · ' + w.cat.toUpperCase(), 28, 118, cw - 56);
    });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(.26, .081), new THREE.MeshBasicMaterial({ map: label, toneMapped: false }));
    lab.position.set(w.w / 2 + .26, -w.h / 2 + .2, .002); g.add(lab);
    scene.add(g);
    const it = Object.assign({}, w, { group: g, mat, i });
    canvas.userData.work = it; frame.userData.work = it; lab.userData.work = it;
    clickables.push(canvas, frame, lab);
    works.push(it);
  });
  clickables.push(floorMesh);

  // start in the middle of the big room, looking at the far wall
  const field = works.find(w => w.id === 'w-the-field') || works[0];
  spawn = { x: -1.05, z: -1.6 };
  pos.set(spawn.x, EYE, spawn.z);
  yaw = Math.atan2(-(field.x - spawn.x), -(field.z - spawn.z)); pitch = 0;
  progress();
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
  ui.title.textContent = w.title; ui.cat.textContent = w.cat; ui.card.hidden = false;
  const v = viewFor(w);
  let dy = v.yaw - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); v.yaw = yaw + dy;
  tween(v, 1100);
  requestAnimationFrame(() => ui.card.classList.add('on'));
  root.classList.add('focused');
  if (touch && !w.full) { w.full = true; new THREE.TextureLoader().load(w.tex + '.webp', t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const old = w.mat.map; w.mat.map = t; w.mat.needsUpdate = true; old && old.dispose(); }); }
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
ui.ask.onclick = () => { if (focus && window.studioPv) window.studioPv(focus.id); };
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
    const speed = (keys.ShiftLeft || keys.ShiftRight ? 3.4 : 1.9) * (walkTo ? 1.1 : 1);
    const wx = (-Math.sin(yaw) * f + Math.cos(yaw) * s) * speed, wz = (-Math.cos(yaw) * f - Math.sin(yaw) * s) * speed;
    vel.x += (wx - vel.x) * Math.min(1, dt * 10); vel.y += (wz - vel.y) * Math.min(1, dt * 10);
    const before = pos.clone();
    pos.x += vel.x * dt; pos.z += vel.y * dt;
    collide(pos);
    if (walkTo && pos.distanceTo(before) < speed * dt * .15 && l > .2) walkTo = null; // blocked
    const moving = Math.hypot(vel.x, vel.y);
    bob += moving * dt * 6.5;
    pos.y = EYE + (reduceMotion ? 0 : Math.sin(bob) * .018 * Math.min(1, moving / 1.9));
    if (moving > .3 && !root.classList.contains('hinted')) root.classList.add('hinted');
  }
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
