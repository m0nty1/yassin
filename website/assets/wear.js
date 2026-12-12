/* the clothing gallery of the museum: every piece from the shop hangs on a ring that turns slowly around the bench,
   and the mirrors on its three walls let a visitor try a piece on, and then walk about in it.
   A piece is made from its shop photo alone: the photo is cut out of its plain background here, in the browser, and
   given body like a garment lying on a table. So a new piece added to the shop shows up here with no extra work. */
export default function wearRoom(C) {
  const { THREE, scene, camera, renderer, room: RM, clickables, T } = C;
  const ar = document.documentElement.lang === 'ar', ROOT = window.ROOT || '';
  const items = C.items.filter(it => it && it.front);
  const KIND = { jackets: 'top', hoodies: 'top', tees: 'top', denim: 'bottom', trousers: 'bottom', bags: 'bag' };
  const HEIGHT = { jackets: .8, hoodies: .88, tees: .72, denim: 1.06, trousers: 1.06, bags: .76 };   // metres, top to hem, as the photo shows it
  const s = RM.s, len = Math.abs(RM.za - RM.zb), dep = Math.abs(RM.xb - RM.xa);
  const TH = C.touch ? 384 : 512;

  /* ---------- a shop photo becomes a cut-out ---------- */
  function cutOut(img, wantBack) {
    const h = Math.min(TH, img.naturalHeight), w = Math.max(8, Math.round(img.naturalWidth * h / img.naturalHeight));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
    const im = g.getImageData(0, 0, w, h), d = im.data, n = w * h;
    // the colour of the background: the middle value along the four edges
    const edge = []; for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
    const med = c => { const a = edge.map(i => d[i * 4 + c]).sort((p, q) => p - q); return a[a.length >> 1]; };
    const br = med(0), bg_ = med(1), bb = med(2);
    const near = i => Math.max(Math.abs(d[i * 4] - br), Math.abs(d[i * 4 + 1] - bg_), Math.abs(d[i * 4 + 2] - bb)) < 22;
    if (edge.filter(near).length < edge.length * .8) return null;        // not a plain background: the caller shows the photo as it is
    // everything of that colour that touches the edge is background
    const bg = new Uint8Array(n), st = new Int32Array(n); let sp = 0;
    edge.forEach(i => { if (!bg[i] && near(i)) { bg[i] = 1; st[sp++] = i; } });
    while (sp) {
      const i = st[--sp], x = i % w;
      if (x > 0 && !bg[i - 1] && near(i - 1)) { bg[i - 1] = 1; st[sp++] = i - 1; }
      if (x < w - 1 && !bg[i + 1] && near(i + 1)) { bg[i + 1] = 1; st[sp++] = i + 1; }
      if (i >= w && !bg[i - w] && near(i - w)) { bg[i - w] = 1; st[sp++] = i - w; }
      if (i < n - w && !bg[i + w] && near(i + w)) { bg[i + w] = 1; st[sp++] = i + w; }
    }
    // what is left, in separate pieces: specks and soft shadows are dropped
    const lab = new Int32Array(n), parts = [];
    for (let i0 = 0; i0 < n; i0++) {
      if (bg[i0] || lab[i0]) continue;
      const id = parts.length + 1, p = { id, n: 0, x0: w, x1: 0, y0: h, y1: 0 }; lab[i0] = id; st[sp++] = i0;
      while (sp) {
        const i = st[--sp], x = i % w, y = (i / w) | 0; p.n++; if (x < p.x0) p.x0 = x; if (x > p.x1) p.x1 = x; if (y < p.y0) p.y0 = y; if (y > p.y1) p.y1 = y;
        if (x > 0 && !bg[i - 1] && !lab[i - 1]) { lab[i - 1] = id; st[sp++] = i - 1; }
        if (x < w - 1 && !bg[i + 1] && !lab[i + 1]) { lab[i + 1] = id; st[sp++] = i + 1; }
        if (i >= w && !bg[i - w] && !lab[i - w]) { lab[i - w] = id; st[sp++] = i - w; }
        if (i < n - w && !bg[i + w] && !lab[i + w]) { lab[i + w] = id; st[sp++] = i + w; }
      }
      parts.push(p);
    }
    if (!parts.length) return null;
    parts.sort((p, q) => q.n - p.n);
    let keep = parts.filter(p => p.n >= parts[0].n * .04 && (p.y1 - p.y0) > (parts[0].y1 - parts[0].y0) * .25);
    // a photo that shows the piece twice, side by side: the left one is the front, the right one the back
    let second = null;
    if (keep.length > 1 && keep[1].n > keep[0].n * .35 && Math.abs((keep[1].y1 - keep[1].y0) / (keep[0].y1 - keep[0].y0) - 1) < .2) {
      const [a, b] = keep[0].x0 < keep[1].x0 ? [keep[0], keep[1]] : [keep[1], keep[0]], fill = p => p.n / ((p.x1 - p.x0 + 1) * (p.y1 - p.y0 + 1));
      if (a.x1 < b.x0 + (b.x1 - b.x0) * .15) { keep = [a]; second = fill(b) > fill(a) * .85 ? b : null; }   // a back the cut-out has eaten holes into is not used
    }
    // cuts a box out of the photo. sel(x, y) says what a point is: 0 nothing, 1 the photo itself, 2 plain cloth (a part the photo does not show)
    const box = (x0, x1, y0, y1, sel, cloth) => {
      x0 = Math.max(0, x0 - 2); x1 = Math.min(w - 1, x1 + 2); y0 = Math.max(0, y0 - 2); y1 = Math.min(h - 1, y1 + 2);
      const cw = x1 - x0 + 1, ch = y1 - y0 + 1, out = document.createElement('canvas'); out.width = cw; out.height = ch;
      const og = out.getContext('2d', { willReadFrequently: true }), od = og.createImageData(cw, ch), a = new Uint8Array(cw * ch);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) a[y * cw + x] = sel(x + x0, y + y0);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {     // a soft edge, one pixel wide
        const k = y * cw + x, i = ((y + y0) * w + x + x0) * 4, pl = a[k] === 2; let sum = 0, c = 0;
        for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if (X >= 0 && X < cw && Y >= 0 && Y < ch) { sum += a[Y * cw + X] ? 255 : 0; c++; } }
        od.data[k * 4] = pl ? cloth[0] : d[i]; od.data[k * 4 + 1] = pl ? cloth[1] : d[i + 1]; od.data[k * 4 + 2] = pl ? cloth[2] : d[i + 2]; od.data[k * 4 + 3] = Math.min(a[k] ? 255 : 0, sum / c * 1.25);
      }
      og.putImageData(od, 0, 0);
      return { cv: out, data: od.data, w: cw, h: ch };
    };
    const crop = ps => { const ids = new Set(ps.map(p => p.id)); return box(Math.min(...ps.map(p => p.x0)), Math.max(...ps.map(p => p.x1)), Math.min(...ps.map(p => p.y0)), Math.max(...ps.map(p => p.y1)), (x, y) => ids.has(lab[y * w + x]) ? 1 : 0); };
    // one piece shown twice in one photo, its front lying over its back: the outline then has two necklines.
    // Each side is the half that shows, and the same shape again for the half that does not.
    if (wantBack && !second && keep.length === 1) {
      const p = keep[0], H = p.y1 - p.y0, W = p.x1 - p.x0, cap = p.y0 + H * .4, thr = H * .03, pr = [];
      for (let x = p.x0; x <= p.x1; x++) { let y = p.y0; while (y < cap && lab[y * w + x] !== p.id) y++; pr.push(y); }
      const hi = []; let mn = pr[0], mni = 0, mx = pr[0], look = 0;
      for (let i = 1; i < pr.length; i++) {
        const v = pr[i]; if (v < mn) { mn = v; mni = i; } if (v > mx) mx = v;
        if (look >= 0 && v > mn + thr) { hi.push(mni); look = -1; mx = v; }
        else if (look <= 0 && v < mx - thr) { look = 1; mn = v; mni = i; }
      }
      if (look > 0 && mn < cap - thr) hi.push(mni);
      if (hi.length === 4 && W > H * 1.2 && Math.abs((hi[1] - hi[0]) / (hi[3] - hi[2]) - 1) < .35) {
        const c1 = p.x0 + (hi[0] + hi[1]) / 2, c2 = p.x0 + (hi[2] + hi[3]) / 2, is = (x, y) => x >= 0 && x < w && lab[y * w + (x | 0)] === p.id;
        const inF = (x, y) => is(x <= c1 ? x : Math.round(2 * c1 - x), y), inB = (x, y) => is(x >= c2 ? x : Math.round(2 * c2 - x), y);
        let cr = 0, cg = 0, cb = 0, cn = 0;                          // the cloth, from the shoulder of the back
        for (let y = p.y0; y < p.y0 + H * .2; y++) for (let x = Math.round(c2 + (p.x1 - c2) * .55); x <= p.x1; x++) if (is(x, y)) { const i = (y * w + x) * 4; cr += d[i]; cg += d[i + 1]; cb += d[i + 2]; cn++; }
        return {
          front: box(p.x0, Math.round(2 * c1 - p.x0), p.y0, p.y1, (x, y) => inF(x, y) ? 1 : 0),
          back: box(Math.round(2 * c2 - p.x1), p.x1, p.y0, p.y1, (x, y) => !inB(x, y) ? 0 : (x < c2 && inF(x, y)) || !is(x, y) ? 2 : 1, cn ? [cr / cn, cg / cn, cb / cn] : [128, 128, 128])
        };
      }
    }
    return { front: crop(keep), back: wantBack && second ? crop([second]) : null };
  }
  // a photo that could not be cut out is shown whole, as a card with round corners
  function asCard(img) {
    const h = Math.min(TH, img.naturalHeight), w = Math.round(img.naturalWidth * h / img.naturalHeight), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true }), r = w * .06;
    g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, h, r); g.arcTo(w, h, 0, h, r); g.arcTo(0, h, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.closePath(); g.clip(); g.drawImage(img, 0, 0, w, h);
    return { front: { cv, data: g.getImageData(0, 0, w, h).data, w, h }, back: null, card: true };
  }

  /* ---------- a cut-out becomes a shape with body ---------- */
  // lays a grid over the cut-out and works out, for every point, how far it is from the edge (d) and how wide the piece is around it (rho)
  function gridOf(P) {
    const gw = 52, gh = Math.max(8, Math.min(110, Math.round(gw * P.h / P.w))), W1 = gw + 1, H1 = gh + 1, N = W1 * H1;
    const inn = new Uint8Array(N), d = new Float32Array(N).fill(1e3);
    for (let j = 0; j < H1; j++) for (let i = 0; i < W1; i++) {
      const x = Math.min(P.w - 1, Math.round(i / gw * (P.w - 1))), y = Math.min(P.h - 1, Math.round(j / gh * (P.h - 1)));
      inn[j * W1 + i] = P.data[(y * P.w + x) * 4 + 3] > 127 && i > 0 && j > 0 && i < gw && j < gh ? 1 : 0;
      if (!inn[j * W1 + i]) d[j * W1 + i] = 0;
    }
    const cx = 1 / gw, cy = (P.h / P.w) / gh, cd = Math.hypot(cx, cy);          // cell size, in widths of the piece
    const relax = (k, k2, c) => { if (d[k2] + c < d[k]) d[k] = d[k2] + c; };
    for (let j = 0; j < H1; j++) for (let i = 0; i < W1; i++) { const k = j * W1 + i; if (i) relax(k, k - 1, cx); if (j) { relax(k, k - W1, cy); if (i) relax(k, k - W1 - 1, cd); if (i < gw) relax(k, k - W1 + 1, cd); } }
    for (let j = gh; j >= 0; j--) for (let i = gw; i >= 0; i--) { const k = j * W1 + i; if (i < gw) relax(k, k + 1, cx); if (j < gh) { relax(k, k + W1, cy); if (i < gw) relax(k, k + W1 + 1, cd); if (i) relax(k, k + W1 - 1, cd); } }
    const rho = new Float32Array(N);
    for (let j = 0; j < H1; j++) for (let i = 0; i < W1; i++) {
      const r = d[j * W1 + i]; if (r <= 0) continue;
      const ri = Math.ceil(r / cx), rj = Math.ceil(r / cy);
      for (let v = Math.max(0, j - rj); v <= Math.min(gh, j + rj); v++) for (let u = Math.max(0, i - ri); u <= Math.min(gw, i + ri); u++) {
        if (Math.hypot((u - i) * cx, (v - j) * cy) <= r && rho[v * W1 + u] < r) rho[v * W1 + u] = r;
      }
    }
    // the outline widths, row by row: where the piece first gets wide is the shoulder line of a top
    const roww = []; for (let j = 0; j < H1; j++) { let a = -1, b = -1; for (let i = 0; i < W1; i++) if (inn[j * W1 + i]) { if (a < 0) a = i; b = i; } roww.push(a < 0 ? 0 : (b - a) / gw); }
    const mx = Math.max(...roww); let sh = 0; for (let j = 0; j < H1 * .5; j++) if (roww[j] >= mx * .62) { sh = j / gh; break; }
    // the colour of the cloth itself, taken just inside the edge, for a back that has no photo
    let cr = 0, cg = 0, cb = 0, cn = 0;
    for (let j = 0; j < H1; j++) for (let i = 0; i < W1; i++) {
      const k = j * W1 + i; if (d[k] < cx * 1.5 || d[k] > cx * 3.5) continue;
      const x = Math.round(i / gw * (P.w - 1)), y = Math.round(j / gh * (P.h - 1)), q = (y * P.w + x) * 4; cr += P.data[q]; cg += P.data[q + 1]; cb += P.data[q + 2]; cn++;
    }
    return { gw, gh, W1, H1, inn, d, rho, shoulder: sh, cloth: cn ? [cr / cn, cg / cn, cb / cn] : [200, 200, 200] };
  }
  // one side of the piece. w,h in metres; cap = how thick it may get; fold(y) lets the part above the neck fall back, for a hood
  function shell(G, w, h, cap, back, mirrorU, fold, worn) {
    const { gw, gh, W1, H1, inn, d, rho } = G, pos = [], uv = [], idx = [], at = new Int32Array(W1 * H1).fill(-1);
    const use = k => inn[k] || (k % W1 > 0 && inn[k - 1]) || (k % W1 < gw && inn[k + 1]) || (k >= W1 && inn[k - W1]) || (k < W1 * gh && inn[k + W1]);
    for (let j = 0; j < H1; j++) for (let i = 0; i < W1; i++) {
      const k = j * W1 + i; if (!use(k)) continue;
      const r = Math.max(rho[k], 1e-4) * w, t = Math.min(1, d[k] * w / (r * .85)), tw = 1 - Math.min(1, d[k] * w / Math.min(r, .06)), z = worn ? Math.min(cap, r * 1.15) * (1 - tw * tw) : Math.min(cap, r) * t * t * (3 - 2 * t);   // hanging: thin at the seams, full in the middle. Worn: it has to clear the body right from the edge
      const u = i / gw, v = j / gh, y = -v * h, f = fold ? fold(v) : 0;
      at[k] = pos.length / 3; pos.push((mirrorU ? .5 - u : u - .5) * w, y, (back ? -z : z) + f); uv.push(u, 1 - v);   // a photo of the back is seen from behind, so it is laid on turned over
    }
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const a = at[j * W1 + i], b = at[j * W1 + i + 1], c = at[(j + 1) * W1 + i], e = at[(j + 1) * W1 + i + 1];
      if (a < 0 || b < 0 || c < 0 || e < 0) continue;
      !back === !mirrorU ? idx.push(a, c, b, b, c, e) : idx.push(a, b, c, b, e, c);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const texOf = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  // the whole garment, both sides: its origin is the top centre
  function garment(it, w, h, cap, fold, worn) {
    const G = new THREE.Group(), L = it.cut, mk = (geo, map) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, alphaTest: .5 })); m.userData.wear = it; G.add(m); return m; };
    mk(shell(L.grid, w, h, cap, false, false, fold, worn), L.tex);
    if (L.backTex) mk(shell(L.backGrid || L.grid, w, h, cap, true, true, fold, worn), L.backTex);
    else mk(shell(L.grid, w, h, cap, true, false, fold, worn), L.plainTex);
    return G;
  }
  // reads a piece's photos and gets it ready. Resolves to false if the photo cannot be read
  const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = /^(\.\.\/|\/|https?:)/.test(src) ? src : ROOT + src; });   // the Arabic pages already carry the path from their own folder
  async function prepare(it) {
    const img = await loadImg(it.front); if (!img) return false;
    let c; try { c = cutOut(img, !it.back) || asCard(img); } catch (e) { return false; }
    const L = it.cut = { grid: gridOf(c.front), tex: texOf(c.front.cv), ratio: c.front.w / c.front.h, card: !!c.card };
    let b = c.back;
    if (!b && it.back) { const bi = await loadImg(it.back); if (bi) { try { const bc = cutOut(bi, false); b = bc && bc.front; } catch (e) {} } }
    if (b) { L.backTex = texOf(b.cv); L.backGrid = gridOf(b); }
    else {                                                           // no photo of the back: plain cloth in the piece's own colour
      const p = document.createElement('canvas'); p.width = c.front.w >> 1; p.height = c.front.h >> 1;
      const g = p.getContext('2d'); g.drawImage(c.front.cv, 0, 0, p.width, p.height); g.globalCompositeOperation = 'source-in';
      const k = L.card ? [238, 232, 220] : L.grid.cloth; g.fillStyle = `rgb(${k[0] | 0},${k[1] | 0},${k[2] | 0})`; g.fillRect(0, 0, p.width, p.height);
      L.plainTex = texOf(p);
    }
    it.kind = KIND[it.cat] || 'top'; it.h = HEIGHT[it.cat] || .8; it.w = it.h * L.ratio;
    return true;
  }

  /* ---------- the ring ---------- */
  const DARK = new THREE.MeshLambertMaterial({ color: '#2B2A28' }), WIRE = new THREE.LineBasicMaterial({ color: '#8E8A82' });
  const ax = Math.max(2.0, dep / 2 - 2.3), az = Math.max(2.0, len / 2 - 2.3);   // half sizes of the oval: clear of the skylight inside it, and of the mirrors on the walls
  const ell = u => [RM.xm + ax * Math.cos(u), RM.zm + az * Math.sin(u)];
  const TAB = 720, cum = [0]; for (let i = 1; i <= TAB; i++) { const a = ell((i - 1) / TAB * 6.2832), b = ell(i / TAB * 6.2832); cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const PER = cum[TAB];
  const along = m => {                                                // metres along the oval -> the point and the way it runs
    m = ((m % PER) + PER) % PER; let lo = 0, hi = TAB; while (hi - lo > 1) { const mid = (lo + hi) >> 1; cum[mid] <= m ? lo = mid : hi = mid; }
    const u = (lo + (m - cum[lo]) / (cum[hi] - cum[lo])) / TAB * 6.2832, p = ell(u);
    return { x: p[0], z: p[1], out: Math.atan2(Math.cos(u) / ax, Math.sin(u) / az) };   // 'out' = heading of the outward normal
  };
  { // the rail on the ceiling
    const pts = []; for (let i = 0; i <= 160; i++) { const p = ell(i / 160 * 6.2832); pts.push(new THREE.Vector3(p[0], RM.h - .035, p[1])); }
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 240, .014, 6, true), DARK));
  }
  const n = items.length, gap = PER / Math.max(1, n), turn = gap >= 1.02 ? 0 : Math.min(1.05, Math.acos(Math.max(.3, gap / 1.06)));   // too many to hang face out: they overlap like clothes on a rail
  const hooks = items.map((it, i) => {
    const H = new THREE.Group(), S = new THREE.Group(); H.add(S); scene.add(H);
    const top = 1.98;
    S.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, top + .07, 0), new THREE.Vector3(0, RM.h - .03, 0)]), WIRE));
    const hook = new THREE.Mesh(new THREE.TorusGeometry(.03, .005, 6, 16, Math.PI * 1.45), DARK); hook.position.y = top + .04; hook.rotation.z = -.5; S.add(hook);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, 1, 8), DARK); bar.rotation.z = Math.PI / 2; bar.position.y = top + .005; bar.visible = false; S.add(bar);
    const sh = C.blob(0, 0, 1, .6, H, .42);
    H.visible = false;                                               // nothing hangs until its photo is ready
    return { it, H, S, top, bar, sh, m: i * gap, ph: i * 1.7, ready: false };
  });
  function hang(k) {
    const { it, S, top, bar, sh } = k, g = garment(it, it.w, it.h, it.cut.card ? .012 : Math.min(.075, it.w * .13));
    g.position.y = top; S.add(g); g.children.forEach(m => clickables.push(m));
    k.H.visible = true; bar.scale.y = it.w * .5; bar.visible = true; sh.scale.set(Math.max(.5, it.w), 1, 1); k.ready = true;
  }
  let drift = 0, started = false, speed = C.reduceMotion ? 0 : .11, cur = 0;
  function placeAll(t) {
    for (const k of hooks) {
      const p = along(k.m + drift); k.H.position.set(p.x, 0, p.z);
      k.H.rotation.y = p.out + turn + (C.reduceMotion ? 0 : Math.sin(t * .0005 + k.ph) * .07);
      k.S.rotation.z = C.reduceMotion ? 0 : Math.sin(t * .00037 + k.ph) * .012;
    }
  }
  async function startLoading() {
    for (const k of hooks) { if (await prepare(k.it)) hang(k); else k.failed = true; await new Promise(r => setTimeout(r, 30)); }
  }

  /* ---------- the mirrors ---------- */
  // one on each end wall and, in a long room, three along the back wall. Only the nearest ones you are looking at really reflect:
  // the others rest as plain silvered glass, so a phone never has to draw the room more than twice.
  const MW = RM.h > 7 ? 3.6 : 3.0, MH = RM.h > 7 ? 3.9 : 2.85, MY = .1;   // taller glass in a high room
  const arch = (sh) => { sh.moveTo(-MW / 2, 0); sh.lineTo(MW / 2, 0); sh.lineTo(MW / 2, MH - MW * .42); sh.bezierCurveTo(MW / 2, MH - MW * .1, MW * .3, MH, 0, MH); sh.bezierCurveTo(-MW * .3, MH, -MW / 2, MH - MW * .1, -MW / 2, MH - MW * .42); sh.closePath(); return sh; };
  const vcam = new THREE.PerspectiveCamera(); vcam.layers.enable(1);
  const POOL = Array.from({ length: C.touch ? 1 : 2 }, () => new THREE.WebGLRenderTarget(C.touch ? 512 : 1024, C.touch ? 512 : 1024, { samples: C.touch ? 0 : 4, type: THREE.HalfFloatType }));
  const FLAT = { value: 0 }, BRASS = new THREE.MeshStandardMaterial({ color: '#B8924A', roughness: .35, metalness: .7 });
  const archGeo = new THREE.ShapeGeometry(arch(new THREE.Shape()), 40);
  const frameGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arch(new THREE.Shape()).getPoints(40).map(p => new THREE.Vector3(p.x, p.y, 0)), true, 'catmullrom', .05), 260, .022, 8, true);
  const plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), rot = new THREE.Matrix4();
  const mirrors = [];
  function addMirror(px, pz, nx, nz) {
    const texM = new THREE.Matrix4(), mesh = new THREE.Mesh(archGeo, new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, textureMatrix: { value: texM }, on: { value: 0 }, plain: FLAT },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; void main(){ vUv = textureMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D tDiffuse; uniform float on; uniform float plain; varying vec4 vUv;\n void main(){ vec4 base = texture2DProj(tDiffuse, vUv); gl_FragColor = vec4(mix(vec3(.74, .76, .76), base.rgb * vec3(.93, .95, .95) + .015, on * (1.0 - plain)), 1.0);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }'
    }));
    mesh.position.set(px, MY, pz); mesh.rotation.y = Math.atan2(nx, nz); scene.add(mesh);
    const fr = new THREE.Mesh(frameGeo, BRASS); fr.position.copy(mesh.position); fr.rotation.copy(mesh.rotation); scene.add(fr);
    const M = { mesh, texM, px, pz, nrm: new THREE.Vector3(nx, 0, nz), mpos: new THREE.Vector3(px, MY + MH / 2, pz), rt: null, on: 0, want: false, score: 0 };
    mesh.onBeforeRender = (rnd, scn, cam) => {
      if (cam !== camera || !M.rt) return;
      const nrm = M.nrm, mpos = M.mpos;
      v3.setFromMatrixPosition(cam.matrixWorld); v1.subVectors(mpos, v3); if (v1.dot(nrm) > 0) return;
      v1.reflect(nrm).negate().add(mpos);
      rot.extractRotation(cam.matrixWorld);
      v2.set(0, 0, -1).applyMatrix4(rot).add(v3); v2.subVectors(mpos, v2).reflect(nrm).negate().add(mpos);
      vcam.position.copy(v1); vcam.up.set(0, 1, 0).applyMatrix4(rot).reflect(nrm); vcam.lookAt(v2); vcam.far = cam.far; vcam.updateMatrixWorld(); vcam.projectionMatrix.copy(cam.projectionMatrix);
      texM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse).multiply(mesh.matrixWorld);
      plane.setFromNormalAndCoplanarPoint(nrm, mpos).applyMatrix4(vcam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const pm = vcam.projectionMatrix.elements;
      q.set((Math.sign(clip.x) + pm[8]) / pm[0], (Math.sign(clip.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]); clip.multiplyScalar(2 / clip.dot(q));
      pm[2] = clip.x; pm[6] = clip.y; pm[10] = clip.z + 1 - .003; pm[14] = clip.w;
      mesh.visible = false; FLAT.value = 1;                           // a mirror seen inside another mirror stays plain
      const rt0 = rnd.getRenderTarget(), au = rnd.shadowMap.autoUpdate, nu = rnd.shadowMap.needsUpdate; rnd.shadowMap.autoUpdate = false; rnd.shadowMap.needsUpdate = false;
      rnd.setRenderTarget(M.rt); rnd.state.buffers.depth.setMask(true); if (rnd.autoClear === false) rnd.clear(); rnd.render(scn, vcam);
      rnd.setRenderTarget(rt0); rnd.shadowMap.autoUpdate = au; rnd.shadowMap.needsUpdate = nu; mesh.visible = true; FLAT.value = 0;
    };
    mirrors.push(M); return M;
  }
  const backs = len >= 18 ? [-.29, 0, .29] : [0];
  backs.forEach(k => addMirror(RM.xb - s * .035, RM.zm + k * len, -s, 0));
  addMirror(RM.xm, Math.max(RM.za, RM.zb) - .035, 0, -1); addMirror(RM.xm, Math.min(RM.za, RM.zb) + .035, 0, 1);
  { // a line of text beside the middle mirror
    const tx = C.canvasTex(640, 300, (g, w, h) => {
      g.fillStyle = '#FFFEFB'; g.fillRect(0, 0, w, h); g.fillStyle = '#1C1C1C'; g.textAlign = 'center'; g.direction = ar ? 'rtl' : 'ltr';
      g.font = ar ? '500 54px Alexandria, sans-serif' : '500 56px "Playfair Display", serif'; g.fillText(T('Paintings you can wear'), w / 2, 118, w - 60);
      g.fillStyle = '#6B645A'; g.font = ar ? '34px Alexandria, sans-serif' : '34px Inter, sans-serif'; g.fillText(T('Pick a piece from the ring, then try it on here.'), w / 2, 200, w - 60);
    });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(.62, .29), new THREE.MeshBasicMaterial({ map: tx })); pl.position.set(RM.xb - s * .015, 1.5, RM.zm - s * (MW / 2 + .6)); pl.rotation.y = -s * Math.PI / 2; scene.add(pl);
  }
  const cdir = new THREE.Vector3();
  function mirrorsTick(dt, live) {
    camera.getWorldDirection(cdir);
    for (const M of mirrors) {
      const dx = M.px - camera.position.x, dz = M.pz - camera.position.z, dist = Math.hypot(dx, dz) || 1e-3;
      const front = -(dx * M.nrm.x + dz * M.nrm.z) > .25, facing = (dx * cdir.x + dz * cdir.z) / dist > .12 || dist < 2.6;
      M.score = live && front && facing && dist < 17 ? dist : 1e9;
    }
    const best = mirrors.filter(M => M.score < 1e9).sort((a, b) => a.score - b.score).slice(0, POOL.length);
    for (const M of mirrors) M.want = best.includes(M);
    for (const M of best) if (!M.rt) {
      let rt = POOL.find(r => !mirrors.some(o => o.rt === r));
      if (!rt) { const o = mirrors.find(o => o.rt && !o.want); if (o) { rt = o.rt; o.rt = null; o.on = 0; } }
      if (rt) { M.rt = rt; M.on = 0; }
    }
    for (const M of mirrors) {
      M.on = Math.max(0, Math.min(1, M.on + (M.want && M.rt ? 1 : -1) * dt * 3.5));
      if (!M.want && M.on <= 0) M.rt = null;
      const u = M.mesh.material.uniforms; u.on.value = M.on; u.tDiffuse.value = M.rt ? M.rt.texture : null;
    }
  }

  /* ---------- you, as the mirror sees you ---------- */
  const me = C.visitor(C.look); me.G.traverse(o => o.layers.set(1)); me.G.visible = false;
  const worn = { top: null, bottom: null, bag: null }, wornG = {}, torso = me.body.children[0];
  let ph = 0, sw = 0, seen = 0, side = -1;                 // seen: you are looking at yourself from outside. side: -1 from the front, 1 from behind
  const layers = () => me.G.traverse(o => { o.layers.set(1); if (seen) o.layers.enable(0); });
  const wearing = () => !!(worn.top || worn.bottom || worn.bag);
  function dress() {
    for (const k in wornG) { wornG[k].parent && wornG[k].parent.remove(wornG[k]); wornG[k].traverse(o => o.geometry && o.geometry.dispose()); delete wornG[k]; }
    const K = .86;                                         // the figure is a little smaller than life
    const t = worn.top, b = worn.bottom, g = worn.bag;
    me.arms.forEach((a, e) => { a.visible = true; a.rotation.z = (e ? 1 : -1) * .1; a.children[0].visible = true; });
    me.legs.forEach(l => { l.children[0].visible = true; });
    torso.scale.set(t ? .84 : 1, 1, t ? .56 : .68);        // under a top the figure's own jumper pulls in, so it does not show through
    if (b) {
      // trousers are cut down the middle, and each half goes with its leg
      const h = .93, w = h * b.cut.ratio, G0 = garment(b, w, h, .12, null, true);
      me.legs.forEach((l, e) => {
        const sd = e ? 1 : -1, P = new THREE.Group(); P.position.set(-sd * .095, .99 - .86, 0);
        G0.children.forEach(m => {
          const g = m.geometry.clone(), pa = g.attributes.position, ix = g.index.array, out = [];
          for (let i = 0; i < ix.length; i += 3) if ((pa.getX(ix[i]) + pa.getX(ix[i + 1]) + pa.getX(ix[i + 2])) * sd >= 0) out.push(ix[i], ix[i + 1], ix[i + 2]);
          g.setIndex(out); P.add(new THREE.Mesh(g, m.material));
        });
        l.add(P); wornG['leg' + e] = P; l.children[0].visible = false;
      });
      G0.children.forEach(m => m.geometry.dispose());
    }
    if (t) {
      const shl = t.cut.card ? 0 : t.cut.grid.shoulder, k = Math.max(K, .72 / (t.h * (1 - shl))), h = t.h * k, w = t.w * k;   // long enough to reach the hips
      const G = garment(t, w, h, .17, v => v < shl ? -(t.cat === 'hoodies' ? .2 : t.cat === 'tees' ? .02 : .1) * Math.min(1, (shl - v) / Math.max(.02, shl) * 3) : 0, true);   // a hood, or a collar, lies back behind the neck
      G.position.set(0, 1.5 + shl * h, 0); me.body.add(G); wornG.top = G;
      const long = t.cat !== 'tees';
      me.arms.forEach((a, e) => { const sd = e ? 1 : -1; if (long) a.visible = false; else a.rotation.z = sd * .26; });
    }
    if (g) { const h = g.h * .8, w = h * g.cut.ratio, G = garment(g, w, h, .03); G.position.set(-.33, 1.44, .0); G.rotation.y = .25; me.body.add(G); wornG.bag = G; }
    for (const k in wornG) wornG[k].traverse(o => { o.userData = {}; });
    layers(); pills();
  }

  /* ---------- seeing yourself walk ---------- */
  // two small buttons beside the others: one steps outside yourself, so you can walk about and see what you have on; one turns the camera round you
  const bSee = document.createElement('button'), bTurn = document.createElement('button');
  [bSee, bTurn].forEach(b => { b.type = 'button'; b.className = 'st-pill'; b.hidden = true; });
  { const ref = document.getElementById('stLook') || document.getElementById('stInvite'); if (ref && ref.parentNode) { ref.parentNode.insertBefore(bSee, ref); ref.parentNode.insertBefore(bTurn, ref); } else C.root.append(bSee, bTurn); }
  function pills() {
    if (!wearing() && seen) seen = 0;
    bSee.hidden = !wearing(); bTurn.hidden = !seen; bSee.textContent = seen ? T('Back to your own eyes') : T('See yourself'); bTurn.textContent = T('Turn the camera');
    bSee.setAttribute('aria-pressed', seen ? 'true' : 'false');
  }
  bSee.onclick = () => { seen = seen ? 0 : 1; if (seen) close(); layers(); pills(); };
  bTurn.onclick = () => { side = -side; };
  let dcam = 0, ocam = -1, focusedNow = false;
  const tgt = new THREE.Vector3();
  // called after the museum has placed the camera at your eyes: moves it out, in front of you or behind you
  function cam(pos, yaw, pitch) {
    const want = seen && !focusedNow ? 3.1 : 0;
    if (!want && dcam < .02) { dcam = 0; return; }
    const p = Math.max(-1.0, Math.min(.45, pitch - .1)), fx = -Math.sin(yaw), fz = -Math.cos(yaw), cp = Math.cos(p);
    const clear = o => { let d = want; for (; d > .5; d -= .25) { tgt.set(pos.x - o * fx * cp * (d + .3), 0, pos.z - o * fz * cp * (d + .3)); if (!C.crosses(pos, tgt)) break; } return d; };
    let o = side, d = want ? clear(o) : 0;                 // o: 1 the camera looks the way you walk, -1 it looks back at you
    if (want && d < 1.7) { const d2 = clear(-o); if (d2 > d + .4) { o = -o; d = d2; } }   // a wall in the way: look from the other side
    if (o !== ocam) { ocam = o; dcam = Math.min(dcam, .6); }
    dcam += (d - dcam) * (d < dcam ? .5 : .12);
    const y = Math.max(.35, Math.min(RM.h - .5, 1.15 - Math.sin(p) * dcam));
    o = ocam; camera.position.set(pos.x - o * fx * cp * dcam, y, pos.z - o * fz * cp * dcam);
    camera.rotation.set(p, o > 0 ? yaw : yaw + Math.PI, 0, 'YXZ');
  }

  /* ---------- the card ---------- */
  const card = document.createElement('section'); card.className = 'st-card st-wear'; card.hidden = true; card.setAttribute('aria-live', 'polite');
  card.innerHTML = '<small></small><h2 dir="auto"></h2><p></p><div class="st-acts"><button class="btn fill" type="button" data-a="try"></button><a class="btn" data-a="shop"></a><div class="st-nav"><button type="button" data-a="off"></button><button type="button" data-a="close"></button></div></div>';
  C.root.appendChild(card);
  const el = a => card.querySelector(a), bTry = el('[data-a=try]'), bShop = el('[data-a=shop]'), bOff = el('[data-a=off]'), bClose = el('[data-a=close]');
  bShop.textContent = T('See it in the shop'); bOff.textContent = T('Take it off'); bClose.textContent = T('Keep walking');
  const fmt = v => v ? T('{n} EGP', { n: v.toLocaleString('en-US') }) : T('Price on call');
  function open(it) {
    if (!it.cut) return;
    cur = it; C.unlock();
    el('small').textContent = it.sold ? T('Sold out') : T('Painted by hand');
    el('h2').textContent = ar ? (it.ar || it.en) : it.en; el('p').textContent = fmt(it.price);
    bShop.href = 'clothing.html#' + it.id;
    const on = worn[it.kind] === it; bTry.textContent = on ? T('Look in the mirror') : T('Try it on'); bOff.hidden = !on;
    card.hidden = false; requestAnimationFrame(() => card.classList.add('on'));
  }
  function close() { if (card.hidden) return; cur = 0; card.classList.remove('on'); setTimeout(() => { if (!cur) card.hidden = true; }, 400); }
  let at = { x: RM.xm, z: RM.zm };
  const spot = () => {                                               // stand in front of the nearest mirror, looking a little down
    if (seen) return;
    const M = mirrors.slice().sort((a, b) => Math.hypot(a.px - at.x, a.pz - at.z) - Math.hypot(b.px - at.x, b.pz - at.z))[0];
    C.go({ x: M.px + M.nrm.x * 1.45, z: M.pz + M.nrm.z * 1.45 }, Math.atan2(M.nrm.x, M.nrm.z), -.4);
  };
  bTry.onclick = () => { if (!cur) return; worn[cur.kind] = cur; dress(); spot(); open(cur); try { window.YTrack && window.YTrack.ev('museum_try_on', { item: cur.id }); } catch (e) {} };
  bOff.onclick = () => { if (!cur) return; worn[cur.kind] = null; dress(); open(cur); };
  bClose.onclick = close;
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  /* ---------- every frame ---------- */
  function tick(dt, t, pos, yaw, moving, focused) {
    const dx = pos.x - RM.xm, dz = pos.z - RM.zm, far = Math.hypot(dx, dz);
    at = pos; focusedNow = focused;
    if (!started && far < 40) { started = true; startLoading(); }
    if (far < 46) { if (!cur) drift += speed * dt; placeAll(t); }
    const inside = Math.abs(dz) < len / 2 + 1 && s * (pos.x - RM.xa) > -6;
    mirrorsTick(dt, far < 30 && !focused);
    me.G.visible = inside || !!seen;
    if (me.G.visible) {
      me.G.position.set(pos.x, 0, pos.z); me.G.rotation.y = yaw + Math.PI;
      const mv = moving > .3 ? 1 : 0; sw += (mv - sw) * Math.min(1, dt * 6); if (mv) ph += dt * 6.5;
      const a = Math.sin(ph) * sw; me.legs[0].rotation.x = a * .45; me.legs[1].rotation.x = -a * .45; me.arms[0].rotation.x = -a * .36; me.arms[1].rotation.x = a * .36;
    }
    if (cur && far > Math.max(len, dep)) close();
  }
  return { tick, cam, open, close, hooks, worn, mirrors };
}
