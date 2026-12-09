/* Bring the colour back: a grey painting, a brush, and grey blots that try to wash it out again */
(function () {
  // three rounds; the paintings are drawn at random from the works on the site, different every visit
  const POOL = (window.GAME_WORKS || []).slice(), ROUNDS = [{ time: 40, blots: 2 }, { time: 40, blots: 3 }, { time: 45, blots: 4 }], ROUND = [T('Round one'), T('Round two'), T('Round three')];
  const FALLBACK = [{ id: 'flowers', src: 'img/game/flowers.webp', name: 'Yellow Flowers' }, { id: 'field', src: 'img/game/field.webp', name: 'The Field' }, { id: 'cat', src: 'img/game/cat.webp', name: 'Cat and Roses' }];
  function draw3() {
    const from = POOL.length >= 3 ? POOL.slice() : FALLBACK.slice(), out = [];
    while (out.length < 3) out.push(from.splice(Math.floor(Math.random() * from.length), 1)[0]);
    return out.map((w, i) => Object.assign({}, w, ROUNDS[i]));
  }
  let LEVELS = draw3();
  const GOAL = .8, GW = 48, GH = 36;
  const box = document.getElementById('gBox'), cv = document.getElementById('gCv'), g = cv.getContext('2d');
  const hudPct = document.getElementById('gPct'), hudBar = document.querySelector('#gBar i'), hudTime = document.getElementById('gTime'), hudLvl = document.getElementById('gLvl');
  const scr = document.getElementById('gScreen'), scrH = scr.querySelector('h2'), scrP = scr.querySelector('p'), scrBtn = scr.querySelector('button');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let lvl = 0, img = null, grey = null, cover = null, cg = null, W = 0, H = 0, dpr = 1, grid = null, left = 0, state = 'menu';
  let blots = [], flower = null, big = 0, tStart = 0, tLeft = 0, last = 0, pointer = null, lx = -1, ly = -1;
  const best = JSON.parse(localStorage.getItem('yassin-game') || '{}');
  const shareBtn = document.getElementById('gShare'), join = document.getElementById('gJoin'), rank = document.getElementById('gRank'), small = scr.querySelector('small');
  const S = window.YShare, NET = window.YNET || null;
  // a friend's link: game.html?p=ART-0095&r=2&t=23&by=Sara opens that painting, in that round, with their time to beat
  const qs = new URLSearchParams(location.search), dare = (() => {
    const p = parseInt(qs.get('r'), 10) - 1, t = parseInt(qs.get('t'), 10), w = POOL.find(x => x.id === qs.get('p'));
    if (!(w && p >= 0 && p < 3 && t >= 5 && t <= ROUNDS[p].time)) return null;
    LEVELS = LEVELS.filter(x => x.id !== w.id).slice(0, 3); LEVELS.splice(p, 0, Object.assign({}, w, ROUNDS[p])); LEVELS = LEVELS.slice(0, 3).map((x, i) => Object.assign(x, ROUNDS[i]));   // the same painting, in the same round
    return { p, t, by: S ? S.safeName(qs.get('by')) : '' };
  })();
  let shot = null, lastWin = null;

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
    shareBtn.hidden = join.hidden = true; rank.textContent = ''; small.hidden = true;
    if (win) {
      const key = LEVELS[lvl].name; if (!best[key] || used < best[key]) { best[key] = used; localStorage.setItem('yassin-game', JSON.stringify(best)); }
      const lastLvl = lvl === LEVELS.length - 1;
      scrH.innerHTML = lastLvl ? T('All three are back <em>in colour.</em>') : T('The colour is <em>back.</em>');
      scrP.textContent = T('{name} in {n} seconds. Your best: {best} s.', { name: LEVELS[lvl].name, n: used, best: best[key] });
      if (dare && dare.p === lvl) {
        const who = dare.by || 'your friend', d = dare.t - used;
        scrP.textContent = d > 0 ? T('{n} seconds. You beat {who} by {d}.', { n: used, who, d }) : d < 0 ? T('{n} seconds. {who} is still {d} ahead.', { n: used, who: who[0].toUpperCase() + who.slice(1), d: -d }) : T('{n} seconds. A tie with {who}.', { n: used, who });
      }
      scrBtn.textContent = lastLvl ? T('Play again') : T('Next painting'); scrBtn.onclick = () => { if (lastLvl) LEVELS = draw3(); start(lastLvl ? 0 : lvl + 1); };
      // keep the painting as the player left it, strokes and all
      const sc = Math.max(1, Math.min(img.naturalWidth, 1400) / cv.width);
      shot = document.createElement('canvas'); shot.width = Math.round(cv.width * sc); shot.height = Math.round(cv.height * sc);
      const sg = shot.getContext('2d'); sg.drawImage(img, 0, 0, shot.width, shot.height); sg.drawImage(cover, 0, 0, shot.width, shot.height);
      lastWin = { lvl, used, L: LEVELS[lvl] };
      if (S) shareBtn.hidden = false;
      if (NET) { if (S && S.getName()) post(lvl, used); else join.hidden = false; }
    } else {
      scrH.innerHTML = T('Almost <em>there.</em>'); scrP.textContent = T('You brought back {pct}%. The grey won this time.', { pct });
      scrBtn.textContent = T('Try again'); scrBtn.onclick = () => start(lvl);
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
  scrBtn.onclick = () => start(dare ? dare.p : 0);
  if (dare) {
    scrH.innerHTML = T('{by} did it in <em>{t} seconds.</em>', { by: dare.by || T('A friend'), t: dare.t });
    scrP.textContent = T('"{name}" was grey, and they brought the colour back. Can you do it faster?', { name: LEVELS[dare.p].name });
    scrBtn.textContent = T('Take the challenge');
  }
  const first = dare ? dare.p : 0;

  // ---------- share: the painting as you left it, your time, and a link that dares a friend ----------
  if (S) shareBtn.onclick = () => {
    const w = lastWin; if (!w || !shot) return;
    const L = w.L;
    S.open({
      title: T('Your painting, <em>your time.</em>'), lede: T('Send it to a friend. The link opens the same painting with your time to beat.'),
      kicker: T('Bring the colour back'), art: shot, fit: 'contain',
      head: [{ t: T('I brought the colour') }, { t: T('back.'), i: 1 }],
      sub: n => n ? T('{name} by YASSIN. Colour saved in {n} seconds by {who}.', { name: L.name, n: w.used, who: n }) : T('{name} by YASSIN. Colour saved in {n} seconds.', { name: L.name, n: w.used }),
      facts: n => [[T('Painting'), L.name], [T('Time'), T('{n} s', { n: w.used })], n ? [T('Saved by'), n] : null],
      foot: T('Can you beat it?'),
      url: n => new URL(`game.html?p=${encodeURIComponent(L.id)}&r=${w.lvl + 1}&t=${w.used}${n ? '&by=' + encodeURIComponent(n) : ''}`, location.href).href,
      text: () => T('I brought the colour back to "{name}" in {n} seconds. Can you beat it?', { name: L.name, n: w.used }),
      file: 'yassin-' + L.name.toLowerCase().replace(/[^a-z]+/g, '-') + '.png',
      onClose: () => { if (NET && S.getName() && !w.sent) post(w.lvl, w.used); }
    });
  };

  // ---------- this week's board ----------
  const cols = document.getElementById('gCols');
  const api = (path, opt) => fetch(NET.url + '/rest/v1/' + path, Object.assign({}, opt, { headers: Object.assign({ apikey: NET.key, 'Content-Type': 'application/json' }, opt && opt.headers) }));
  function weekStart() { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString(); }
  function board() {
    if (!NET || !cols) return Promise.resolve([]);
    return api(`game_scores?select=name,secs,level&created_at=gte.${weekStart()}&order=secs.asc,created_at.asc&limit=600`).then(r => r.ok ? r.json() : []).then(rows => {
      const me = S ? S.getName().toLowerCase() : '';
      const tops = LEVELS.map((L, i) => { const seen = new Set(); return rows.filter(r => r.level === i && !seen.has(r.name.toLowerCase()) && seen.add(r.name.toLowerCase())).slice(0, 10); });
      cols.textContent = '';
      LEVELS.forEach((L, i) => {
        const d = document.createElement('div'); d.className = 'g-col';
        const h = document.createElement('h3'); h.textContent = ROUND[i]; d.appendChild(h);
        const ol = document.createElement('ol');
        tops[i].forEach(r => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = r.name; a.dir = 'auto'; b.textContent = r.secs + ' s'; if (me && r.name.toLowerCase() === me) li.className = 'me'; li.append(a, b); ol.appendChild(li); });
        if (!tops[i].length) { const p = document.createElement('p'); p.textContent = T('No one yet this week. Be the first name here.'); d.appendChild(p); } else d.appendChild(ol);
        cols.appendChild(d);
      });
      return tops;
    }).catch(() => []);
  }
  function post(l, secs) {
    const name = S.getName(); if (!name || name.length < 2) return;
    if (lastWin && lastWin.lvl === l) lastWin.sent = true;
    join.hidden = true;
    api('game_scores', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ level: l, secs, name }) }).then(r => r.ok ? board() : []).then(tops => {
      const k = (tops[l] || []).findIndex(r => r.name.toLowerCase() === name.toLowerCase());
      if (k >= 0 && state === 'end') rank.textContent = T("You are number {k} on this week's board.", { k: k + 1 });
    }).catch(() => {});
  }
  if (join) join.addEventListener('submit', e => {
    e.preventDefault();
    const n = S.cleanName(join.querySelector('input').value); if (n.length < 2 || !S.nameOk(n)) { rank.textContent = n.length < 2 ? '' : 'Please pick another name.'; join.querySelector('input').focus(); return; }
    S.setName(n); if (lastWin) post(lastWin.lvl, lastWin.used);
  });
  board();
  // show the first painting, grey, behind the start card
  load(first).then(im => { if (state !== 'menu') return; img = im; layout(); g.drawImage(img, 0, 0, cv.width, cv.height); g.drawImage(cover, 0, 0); hudLvl.textContent = `${first + 1} / ${LEVELS.length} · ${LEVELS[first].name}`; });
  addEventListener('resize', () => { if (state === 'menu' && img) { layout(); g.drawImage(img, 0, 0, cv.width, cv.height); g.drawImage(cover, 0, 0); return; } if (state === 'play' && img) { const keep = cover, kg = grid, kl = left; const ow = cv.width, oh = cv.height; layout(); grid = kg; left = kl; cg.drawImage(keep, 0, 0, ow, oh, 0, 0, cv.width, cv.height); } });
})();
