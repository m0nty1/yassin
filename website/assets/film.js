/* home: the whole page lives inside the film of seven paintings */
(function () {
  const small = Math.min(innerWidth, innerHeight) < 700 && (devicePixelRatio || 1) < 2.5 && innerWidth < 900;
  const DIR = 'film/seven/' + (small ? 'm/' : 'd/'), N = 60;
  // frame where each painting starts; each one carries one part of the page
  const CH = [0, 10, 26, 32, 37, 45, 52, N - 1];
  const K = CH.length - 1;
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  const film = document.querySelector('.film');
  const load = document.getElementById('load');
  const panels = [...document.querySelectorAll('.pn')];
  const ticks = [...document.querySelectorAll('#ticks button')];
  const bar = document.querySelector('#prog i'), ring = document.querySelector('.stamp .ring');

  // split each heading into words so they can settle in one at a time
  panels.forEach(pn => pn.querySelectorAll('h1,h2').forEach(h => {
    let n = 0;
    const walk = node => [...node.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
          const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', n++); s.textContent = w; frag.appendChild(s);
        });
        c.replaceWith(frag);
      } else walk(c);
    });
    walk(h); h.style.setProperty('--n', n);
  }));

  const frames = new Array(N).fill(null);
  const src = i => DIR + String(i).padStart(3, '0') + '.webp';
  function get(i) {
    return new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => { frames[i] = im; res(); }; im.onerror = res; im.src = src(i); });
  }
  load.style.opacity = 0;
  get(0).then(() => { need = true; });
  // chapter frames first (so every painting shows at once), then the frames between, nearest first
  (async () => {
    const first = [...new Set(CH)].filter(i => i > 0), seen = new Set([0, ...first]), rest = [];
    for (let k = 0; k < K; k++) for (let i = CH[k] + 1; i < CH[k + 1]; i++) if (!seen.has(i)) { rest.push(i); seen.add(i); }
    rest.sort((a, b) => Math.min(...CH.map(c => Math.abs(a - c))) - Math.min(...CH.map(c => Math.abs(b - c))));
    await Promise.all(first.map(get));
    for (let k = 0; k < rest.length; k += 8) await Promise.all(rest.slice(k, k + 8).map(get));
  })();

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  let P = 0, cur = 0, need = true;
  // every section gets the same scroll length, whatever its length in the film
  const frameAt = p => { const s = clamp(p, 0, .9999) * K, c = Math.floor(s); return CH[c] + (s - c) * (CH[c + 1] - CH[c]); };

  function nearest(i) { for (let d = 0; d < N; d++) { if (frames[i - d]) return frames[i - d]; if (frames[i + d]) return frames[i + d]; } return null; }
  function cover(im, alpha) {
    const W = cv.width, H = cv.height, s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.globalAlpha = alpha; ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  }
  function render() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    ctx.imageSmoothingQuality = 'high';
    const i = Math.floor(cur), a = cur - i;
    const A = frames[i] || nearest(i), B = frames[Math.min(i + 1, N - 1)];
    if (!A) return;
    cover(A, 1);
    if (B && a > 0.01 && B !== A) cover(B, a);
    ctx.globalAlpha = 1;
  }

  let lastCh = -1;
  function ui(p) {
    const s = clamp(p, 0, .9999) * K, ch = Math.floor(s), local = s - ch;
    const travel = innerHeight * .1;
    panels.forEach((el, i) => {
      let o = 0, r = 0, y = 0;
      if (i === ch) {
        // calm: words settle in one by one, the block drifts a little, then fades
        r = i === 0 ? 1 : clamp((local - .04) / .34, 0, 1);
        o = i === K - 1 ? 1 : 1 - clamp((local - .74) / .22, 0, 1);
        if (i !== 0 && local < .04) o = 0;
        y = (.5 - local) * travel;
      }
      el.style.opacity = o.toFixed(3);
      el.style.setProperty('--r', r.toFixed(3));
      el.style.setProperty('--q', (i === ch ? clamp((local - .02) / .66, 0, 1) : 0).toFixed(3));
      el.style.setProperty('--y', y.toFixed(1) + 'px');
      el.classList.toggle('on', o > .5);
    });
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    if (ring) ring.setAttribute('transform', `rotate(${(p * 200).toFixed(1)} 200 200)`);
    if (ch !== lastCh) { ticks.forEach((t, i) => t.classList.toggle('on', i === ch)); lastCh = ch; }
    nav.classList.toggle('dark', p < 1);
    nav.classList.toggle('solid', p >= 1);
  }
  function tick() {
    requestAnimationFrame(tick);
    const target = frameAt(P);
    const next = reduce ? target : cur + (target - cur) * .12;
    if (Math.abs(next - cur) > .001 || need) { cur = next; render(); need = false; }
  }
  addEventListener('resize', () => need = true);
  requestAnimationFrame(tick);
  const st = ScrollTrigger.create({ trigger: film, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: s => { P = s.progress; ui(P); } });
  ScrollTrigger.create({ trigger: film, start: 'bottom top+=70', onToggle: s => nav.classList.toggle('solid', s.isActive) });
  ticks.forEach((t, i) => t.addEventListener('click', () => {
    const y = st.start + (st.end - st.start) * (i + (i === 0 ? 0 : .5)) / K;
    lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: 'smooth' });
  }));
  ui(0);

  /* the mouse as a brush: the painting leans away, the words lean in, and the cursor leaves soft strokes */
  const fine = matchMedia('(pointer:fine)').matches && !reduce;
  if (!fine) return;
  const stage = document.getElementById('stage'), wrap = document.getElementById('cvWrap');
  const curEl = document.getElementById('cur'), bc = document.getElementById('brush'), bx = bc.getContext('2d');
  let mx = 0, my = 0, tx = 0, ty = 0, px = -1, py = -1, cx = -100, cy = -100, kx = -100, ky = -100, inside = false;
  const BR = [...Array(11)].map(() => ({ o: Math.random() * 2 - 1, w: .8 + Math.random() * 2.4, a: .45 + Math.random() * .5 }));
  function sizeBrush() { const d = Math.min(devicePixelRatio || 1, 2); bc.width = bc.clientWidth * d; bc.height = bc.clientHeight * d; bx.setTransform(d, 0, 0, d, 0, 0); }
  sizeBrush(); addEventListener('resize', sizeBrush);
  let tc = '255,246,220', tt = 0;
  function tint(x, y) {
    const now = performance.now(); if (now - tt < 70) return tc; tt = now;
    try {
      const d = Math.min(devicePixelRatio || 1, 2), c = ctx.getImageData(Math.round(x * d), Math.round(y * d), 1, 1).data;
      const m = k => Math.round(c[k] * .3 + 255 * .7);
      return (tc = `${m(0)},${m(1)},${m(2)}`);
    } catch (e) { return '255,246,220'; }
  }
  stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1;
    kx = e.clientX; ky = e.clientY; inside = true; curEl.classList.add('show');
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (px >= 0) {
      const dx = x - px, dy = y - py, dist = Math.hypot(dx, dy);
      if (dist > 1.5) {
        const nx = -dy / dist, ny = dx / dist, spread = clamp(dist * .7, 6, 22), col = tint(x, y);
        bx.lineCap = 'round';
        BR.forEach(b => {
          bx.strokeStyle = `rgba(${col},${(b.a * .85).toFixed(2)})`; bx.lineWidth = b.w * clamp(dist / 8, .6, 2.2);
          bx.beginPath(); bx.moveTo(px + nx * b.o * spread, py + ny * b.o * spread); bx.lineTo(x + nx * b.o * spread, y + ny * b.o * spread); bx.stroke();
        });
      }
    }
    px = x; py = y;
  });
  stage.addEventListener('pointerleave', () => { inside = false; px = py = -1; tx = ty = 0; curEl.classList.remove('show'); });
  stage.addEventListener('pointerover', e => {
    const a = e.target.closest('a,button,.th img');
    curEl.classList.toggle('big', !!a && !e.target.closest('.ticks'));
    curEl.querySelector('span').textContent = a && a.closest('.btns') ? 'Go' : 'Open';
  });
  // thumbnails tilt toward the brush
  document.querySelectorAll('.pn .th img').forEach(im => {
    im.addEventListener('pointermove', e => { const r = im.getBoundingClientRect(); im.style.setProperty('--rx', ((e.clientX - r.left) / r.width - .5) * 18 + 'deg'); im.style.setProperty('--ry', -((e.clientY - r.top) / r.height - .5) * 18 + 'deg'); });
    im.addEventListener('pointerleave', () => { im.style.setProperty('--rx', '0deg'); im.style.setProperty('--ry', '0deg'); });
    im.addEventListener('click', () => { const a = im.closest('.pn').querySelector('a.more'); if (a) location.href = a.href; });
  });
  (function loop() {
    requestAnimationFrame(loop);
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    stage.style.setProperty('--mx', mx.toFixed(4)); stage.style.setProperty('--my', my.toFixed(4));
    cx += (kx - cx) * .2; cy += (ky - cy) * .2;
    curEl.style.transform = `translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px)`;
    // strokes dry and fade slowly
    bx.save(); bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalCompositeOperation = 'destination-out'; bx.fillStyle = 'rgba(0,0,0,.022)'; bx.fillRect(0, 0, bc.width, bc.height); bx.restore();
  })();
})();
