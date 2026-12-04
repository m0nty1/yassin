/* Bring the colour back: a grey painting, a brush, and grey blots that try to wash it out again */
(function () {
  const LEVELS = [
    { src: 'img/game/flowers.webp', name: 'Yellow Flowers', time: 40, blots: 2 },
    { src: 'img/game/field.webp', name: 'The Field', time: 40, blots: 3 },
    { src: 'img/game/cat.webp', name: 'Cat and Roses', time: 45, blots: 4 }
  ];
  const GOAL = .8, GW = 48, GH = 36;
  const box = document.getElementById('gBox'), cv = document.getElementById('gCv'), g = cv.getContext('2d');
  const hudPct = document.getElementById('gPct'), hudBar = document.querySelector('#gBar i'), hudTime = document.getElementById('gTime'), hudLvl = document.getElementById('gLvl');
  const scr = document.getElementById('gScreen'), scrH = scr.querySelector('h2'), scrP = scr.querySelector('p'), scrBtn = scr.querySelector('button');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let lvl = 0, img = null, grey = null, cover = null, cg = null, W = 0, H = 0, dpr = 1, grid = null, left = 0, state = 'menu';
  let blots = [], flower = null, big = 0, tStart = 0, tLeft = 0, last = 0, pointer = null, lx = -1, ly = -1;
  const best = JSON.parse(localStorage.getItem('yassin-game') || '{}');

  function load(i) {
    return new Promise(res => { const im = new Image(); im.onload = () => res(im); im.src = LEVELS[i].src; });
  }
  function layout() {
    const r = box.getBoundingClientRect(), ar = img.naturalWidth / img.naturalHeight;
    let w = r.width, h = w / ar; if (h > r.height) { h = r.height; w = h * ar; }
    W = Math.round(w); H = Math.round(h); dpr = Math.min(devicePixelRatio || 1, 2);
    cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr;
    // the grey wash that hides the colour
    grey = document.createElement('canvas'); grey.width = cv.width; grey.height = cv.height;
    const gg = grey.getContext('2d'); gg.filter = 'grayscale(1) contrast(.55) brightness(1.32)'; gg.drawImage(img, 0, 0, grey.width, grey.height); gg.filter = 'none';
    gg.fillStyle = 'rgba(246,242,234,.35)'; gg.fillRect(0, 0, grey.width, grey.height);
    cover = document.createElement('canvas'); cover.width = cv.width; cover.height = cv.height; cg = cover.getContext('2d');
    cg.drawImage(grey, 0, 0);
    grid = new Uint8Array(GW * GH); left = GW * GH;
  }
  function mark(x, y, r, val) {
    const cw = W / GW, ch = H / GH;
    for (let gy = Math.max(0, Math.floor((y - r) / ch)); gy <= Math.min(GH - 1, Math.floor((y + r) / ch)); gy++)
      for (let gx = Math.max(0, Math.floor((x - r) / cw)); gx <= Math.min(GW - 1, Math.floor((x + r) / cw)); gx++) {
        const cx = (gx + .5) * cw, cy = (gy + .5) * ch;
        if ((cx - x) ** 2 + (cy - y) ** 2 <= r * r) { const k = gy * GW + gx; if (grid[k] !== val) { grid[k] = val; left += val ? -1 : 1; } }
      }
  }
  // paint: erase the grey with a bristly brush
  function paint(x0, y0, x1, y1) {
    const r = Math.min(W, H) * (big > 0 ? .065 : .036), d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 6));
    cg.save(); cg.globalCompositeOperation = 'destination-out'; cg.scale(dpr, dpr);
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      for (let b = 0; b < 7; b++) {
        const a = Math.random() * 6.28, rr = Math.random() * r * .55;
        cg.fillStyle = `rgba(0,0,0,${.35 + Math.random() * .4})`;
        cg.beginPath(); cg.ellipse(x + Math.cos(a) * rr, y + Math.sin(a) * rr, r * (.35 + Math.random() * .3), r * (.2 + Math.random() * .2), a, 0, 7); cg.fill();
      }
      mark(x, y, r * .8, 1);
    }
    cg.restore();
  }
  function regrey(x, y, r) {
    cg.save(); cg.scale(dpr, dpr); cg.beginPath(); cg.arc(x, y, r, 0, 7); cg.clip(); cg.setTransform(1, 0, 0, 1, 0, 0); cg.drawImage(grey, 0, 0); cg.restore();
    mark(x, y, r * .8, 0);
  }
  function spawnBlot() {
    const s = Math.min(W, H);
    return { x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * 1.6, vy: (Math.random() - .5) * 1.6, r: s * (.06 + Math.random() * .035), wob: Math.random() * 6, gone: 0 };
  }
  function start(i) {
    lvl = i; state = 'load'; hudLvl.textContent = `${i + 1} / ${LEVELS.length} · ${LEVELS[i].name}`;
    load(i).then(im => {
      img = im; layout();
      blots = [...Array(LEVELS[i].blots)].map(spawnBlot); flower = null; big = 0;
      tLeft = LEVELS[i].time; tStart = performance.now(); last = tStart; state = 'play'; scr.hidden = true;
    });
  }
  function end(win) {
    state = 'end'; scr.hidden = false;
    const pct = Math.round((1 - left / (GW * GH)) * 100), used = Math.round(LEVELS[lvl].time - tLeft);
    if (win) {
      const key = LEVELS[lvl].name; if (!best[key] || used < best[key]) { best[key] = used; localStorage.setItem('yassin-game', JSON.stringify(best)); }
      const lastLvl = lvl === LEVELS.length - 1;
      scrH.innerHTML = lastLvl ? 'All three are back <em>in colour.</em>' : 'The colour is <em>back.</em>';
      scrP.textContent = `${LEVELS[lvl].name} in ${used} seconds. Your best: ${best[key]} s.`;
      scrBtn.textContent = lastLvl ? 'Play again' : 'Next painting'; scrBtn.onclick = () => start(lastLvl ? 0 : lvl + 1);
    } else {
      scrH.innerHTML = 'Almost <em>there.</em>'; scrP.textContent = `You brought back ${pct}%. The grey won this time.`;
      scrBtn.textContent = 'Try again'; scrBtn.onclick = () => start(lvl);
    }
  }
  function pos(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  cv.addEventListener('pointerdown', e => { if (state !== 'play') return; cv.setPointerCapture(e.pointerId); pointer = e.pointerId; [lx, ly] = pos(e); paint(lx, ly, lx, ly); });
  cv.addEventListener('pointermove', e => {
    if (state !== 'play') return;
    const [x, y] = pos(e);
    // on a mouse the brush paints while it moves; on touch, while the finger is down
    if (e.pointerType === 'mouse' || pointer === e.pointerId) { if (lx >= 0) paint(lx, ly, x, y); lx = x; ly = y; hit(x, y); }
  });
  const up = () => { pointer = null; lx = ly = -1; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', up);
  function hit(x, y) {
    blots.forEach(b => { if (!b.gone && Math.hypot(b.x - x, b.y - y) < b.r) { b.gone = 200; splash(b.x, b.y, b.r); } });
    if (flower && Math.hypot(flower.x - x, flower.y - y) < flower.r + 10) { big = 300; flower = null; }
  }
  let drops = [];
  function splash(x, y, r) { for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, s = 1 + Math.random() * 4; drops.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 40, r: 2 + Math.random() * r * .12 }); } }

  function frame(now) {
    requestAnimationFrame(frame);
    if (state !== 'play') return;
    const dt = Math.min(50, now - last) / 16.7; last = now;
    tLeft = Math.max(0, LEVELS[lvl].time - (now - tStart) / 1000);
    if (big > 0) big -= dt;
    // blots drift and wash the colour out where they pass
    blots.forEach(b => {
      if (b.gone > 0) { b.gone -= dt; if (b.gone <= 0) Object.assign(b, spawnBlot(), { gone: 0 }); return; }
      b.wob += .03 * dt; b.vx += Math.cos(b.wob) * .03; b.vy += Math.sin(b.wob * 1.3) * .03;
      const sp = Math.hypot(b.vx, b.vy), mx = .7 + lvl * .25; if (sp > mx) { b.vx *= mx / sp; b.vy *= mx / sp; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < b.r || b.x > W - b.r) b.vx *= -1; if (b.y < b.r || b.y > H - b.r) b.vy *= -1;
      b.x = clamp(b.x, b.r, W - b.r); b.y = clamp(b.y, b.r, H - b.r);
      regrey(b.x, b.y, b.r * .75);
    });
    if (!flower && Math.random() < .004 * dt) flower = { x: 40 + Math.random() * (W - 80), y: 40 + Math.random() * (H - 80), r: 22, t: 0 };
    if (flower && (flower.t += dt) > 420) flower = null;
    // draw
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(img, 0, 0, cv.width, cv.height); g.drawImage(cover, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    blots.forEach(b => {
      if (b.gone > 0) return;
      g.save(); g.translate(b.x, b.y);
      const grd = g.createRadialGradient(0, 0, b.r * .1, 0, 0, b.r); grd.addColorStop(0, 'rgba(90,90,90,.55)'); grd.addColorStop(1, 'rgba(120,120,120,0)');
      g.fillStyle = grd; g.beginPath();
      for (let k = 0; k <= 20; k++) { const a = k / 20 * 6.28, rr = b.r * (.85 + Math.sin(a * 3 + b.wob * 2) * .12); g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
      g.fill(); g.restore();
    });
    if (flower) {
      const f = flower, s = 1 + Math.sin(f.t * .1) * .08; g.save(); g.translate(f.x, f.y); g.scale(s, s);
      for (let k = 0; k < 10; k++) { g.rotate(.628); g.fillStyle = '#F2B705'; g.beginPath(); g.ellipse(0, -f.r * .62, f.r * .2, f.r * .45, 0, 0, 7); g.fill(); }
      g.fillStyle = '#5a3a12'; g.beginPath(); g.arc(0, 0, f.r * .38, 0, 7); g.fill(); g.restore();
    }
    drops = drops.filter(d => { d.x += d.vx; d.y += d.vy; d.vx *= .92; d.vy *= .92; d.life -= dt; g.fillStyle = `rgba(242,183,5,${Math.max(0, d.life / 40)})`; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill(); return d.life > 0; });
    if (big > 0) { g.strokeStyle = 'rgba(242,183,5,.9)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W - 3, H - 3); }
    const pct = 1 - left / (GW * GH);
    hudPct.textContent = Math.round(pct * 100) + '%'; hudBar.style.width = Math.min(100, pct / GOAL * 100) + '%';
    hudTime.textContent = Math.ceil(tLeft) + 's'; hudTime.classList.toggle('low', tLeft < 8);
    if (pct >= GOAL) end(true); else if (tLeft <= 0) end(false);
  }
  requestAnimationFrame(frame);
  scrBtn.onclick = () => start(0);
  // show the first painting, grey, behind the start card
  load(0).then(im => { if (state !== 'menu') return; img = im; layout(); g.drawImage(img, 0, 0, cv.width, cv.height); g.drawImage(cover, 0, 0); hudLvl.textContent = `1 / ${LEVELS.length} · ${LEVELS[0].name}`; });
  addEventListener('resize', () => { if (state === 'menu' && img) { layout(); g.drawImage(img, 0, 0, cv.width, cv.height); g.drawImage(cover, 0, 0); return; } if (state === 'play' && img) { const keep = cover, kg = grid, kl = left; const ow = cv.width, oh = cv.height; layout(); grid = kg; left = kl; cg.drawImage(keep, 0, 0, ow, oh, 0, 0, cv.width, cv.height); } });
})();
