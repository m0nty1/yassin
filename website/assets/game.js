/* Bring the colour back: a grey painting, a brush, and grey blots that try to wash it out again */
(function () {
  // twenty paintings in a run, drawn at random from the works on the site; every one is a step harder than the one before
  const POOL = (window.GAME_WORKS || []).slice(), N = 20, LIVES = 3;
  const FALLBACK = [{ id: 'flowers', src: 'img/game/flowers.webp', name: 'Yellow Flowers' }, { id: 'field', src: 'img/game/field.webp', name: 'The Field' }, { id: 'cat', src: 'img/game/cat.webp', name: 'Cat and Roses' }];
  // step i (0 to 19): less time, more grey blots, faster and bigger ones that come back sooner, and fewer sunflowers
  const rule = i => ({ time: Math.round(40 - i * .75), blots: 1 + Math.floor(i / 2.8), speed: .6 + i * .075, size: 1 + i * .015, back: Math.round(200 - i * 6), flower: .0045 - i * .00012 });
  const points = (i, secsLeft) => Math.round((100 + Math.ceil(secsLeft) * 10) * (1 + i * .25));
  const fmt = n => Number(n).toLocaleString('en-US');
  function drawRun(firstId) {
    const from = POOL.length >= 3 ? POOL.slice() : FALLBACK.slice(), out = [];
    const f = firstId ? from.findIndex(x => x.id === firstId) : -1; if (f >= 0) out.push(from.splice(f, 1)[0]);
    let bag = [];
    while (out.length < N) { if (!bag.length) bag = from.filter(x => !out.slice(-2).includes(x)); out.push(bag.splice(Math.floor(Math.random() * bag.length), 1)[0]); }
    return out.map((w, i) => Object.assign({}, w, rule(i)));
  }
  const GOAL = .8, GW = 48, GH = 36;
  const box = document.getElementById('gBox'), cv = document.getElementById('gCv'), g = cv.getContext('2d');
  const hudPct = document.getElementById('gPct'), hudBar = document.querySelector('#gBar i'), hudTime = document.getElementById('gTime'), hudLvl = document.getElementById('gLvl');
  const scr = document.getElementById('gScreen'), scrH = scr.querySelector('h2'), scrP = scr.querySelector('p'), scrBtn = scr.querySelector('button');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let score = 0, lives = LIVES, cleared = 0;
  let lvl = 0, img = null, grey = null, cover = null, cg = null, W = 0, H = 0, dpr = 1, grid = null, left = 0, state = 'menu';
  let blots = [], flower = null, big = 0, tStart = 0, tLeft = 0, last = 0, pointer = null, lx = -1, ly = -1;
  let best = 0; try { best = parseInt(localStorage.getItem('yassin-game-best'), 10) || 0; } catch (e) {}
  const hudScore = document.getElementById('gScore'), hudLives = document.getElementById('gLives');
  const shareBtn = document.getElementById('gShare'), join = document.getElementById('gJoin'), rank = document.getElementById('gRank'), small = scr.querySelector('small');
  const S = window.YShare, NET = window.YNET || null;
  // a friend's link: game.html?p=ART-0095&s=4320&by=Sara starts the run with their painting and shows their score to beat
  const qs = new URLSearchParams(location.search), dareId = (POOL.find(x => x.id === qs.get('p')) || {}).id;
  let LEVELS = drawRun(dareId);
  const dare = (() => { const sc = parseInt(qs.get('s'), 10); return dareId && sc > 0 && sc < 60000 ? { s: sc, by: S ? S.safeName(qs.get('by')) : '' } : null; })();
  function hud() {
    if (hudScore) hudScore.textContent = fmt(score);
    if (hudLives) hudLives.innerHTML = [...Array(LIVES)].map((_, k) => `<i${k < lives ? '' : ' class="off"'}></i>`).join('');
  }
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
    return { x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * 1.6, vy: (Math.random() - .5) * 1.6, r: s * (.06 + Math.random() * .035) * LEVELS[lvl].size, wob: Math.random() * 6, gone: 0 };
  }
  function start(i) {
    lvl = i; state = 'load'; hud(); hudLvl.textContent = `${i + 1} / ${LEVELS.length} · ${LEVELS[i].name}`;
    load(i).then(im => {
      img = im; layout();
      blots = [...Array(LEVELS[i].blots)].map(spawnBlot); flower = null; big = 0;
      tLeft = LEVELS[i].time; tStart = performance.now(); last = tStart; state = 'play'; scr.hidden = true;
    });
  }
  function newRun() { score = 0; lives = LIVES; cleared = 0; LEVELS = drawRun(); start(0); }
  function end(win) {
    state = 'end'; scr.hidden = false;
    if (window.YTrack) YTrack.ev(win ? 'game_win' : 'game_over', { level: lvl + 1 });
    const pct = Math.round((1 - left / (GW * GH)) * 100), used = Math.round(LEVELS[lvl].time - tLeft);
    shareBtn.hidden = join.hidden = true; rank.textContent = ''; small.hidden = true;
    if (win) {
      const pts = points(lvl, tLeft); score += pts; cleared = lvl + 1;
      if (score > best) { best = score; try { localStorage.setItem('yassin-game-best', best); } catch (e) {} }
      const lastLvl = lvl === LEVELS.length - 1;
      scrH.innerHTML = lastLvl ? T('All twenty are back <em>in colour.</em>') : T('The colour is <em>back.</em>');
      scrP.textContent = lastLvl ? T('Final score: {s} points. Your best: {best}.', { s: fmt(score), best: fmt(best) })
        : T('{name} in {n} seconds: +{pts}. Score: {s}. The next one is harder.', { name: LEVELS[lvl].name, n: used, pts: fmt(pts), s: fmt(score) });
      scrBtn.textContent = lastLvl ? T('Play again') : T('Next painting'); scrBtn.onclick = () => { if (lastLvl) newRun(); else start(lvl + 1); };
      // keep the painting as the player left it, strokes and all
      const sc = Math.max(1, Math.min(img.naturalWidth, 1400) / cv.width);
      shot = document.createElement('canvas'); shot.width = Math.round(cv.width * sc); shot.height = Math.round(cv.height * sc);
      const sg = shot.getContext('2d'); sg.drawImage(img, 0, 0, shot.width, shot.height); sg.drawImage(cover, 0, 0, shot.width, shot.height);
      lastWin = { lvl, used, score, L: LEVELS[lvl] };
      if (S) shareBtn.hidden = false;
      if (NET) { if (S && S.getName()) post(lastWin); else join.hidden = false; }
    } else {
      lives--;
      if (lives > 0) {
        scrH.innerHTML = T('Almost <em>there.</em>');
        scrP.textContent = lives === 1 ? T('You brought back {pct}%. One brush left.', { pct }) : T('You brought back {pct}%. {n} brushes left.', { pct, n: lives });
        scrBtn.textContent = T('Try again'); scrBtn.onclick = () => start(lvl);
      } else {
        scrH.innerHTML = T('The grey won <em>this time.</em>');
        scrP.textContent = T('You saved {n} of 20 paintings. Score: {s} points. Your best: {best}.', { n: cleared, s: fmt(score), best: fmt(best) });
        scrBtn.textContent = T('Play again'); scrBtn.onclick = newRun;
        if (S && lastWin && shot) { lastWin.score = score; shareBtn.hidden = false; }
      }
    }
    hud();
    if (dare && (win || lives <= 0)) {
      const who = dare.by || T('your friend'), d = score - dare.s;
      rank.textContent = d > 0 ? T('You passed {who} by {d} points.', { who, d: fmt(d) }) : T('{who} is still {d} points ahead.', { who: who[0].toUpperCase() + who.slice(1), d: fmt(-d) });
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
    blots.forEach(b => { if (!b.gone && Math.hypot(b.x - x, b.y - y) < b.r) { b.gone = LEVELS[lvl].back; splash(b.x, b.y, b.r); } });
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
      const sp = Math.hypot(b.vx, b.vy), mx = LEVELS[lvl].speed; if (sp > mx) { b.vx *= mx / sp; b.vy *= mx / sp; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < b.r || b.x > W - b.r) b.vx *= -1; if (b.y < b.r || b.y > H - b.r) b.vy *= -1;
      b.x = clamp(b.x, b.r, W - b.r); b.y = clamp(b.y, b.r, H - b.r);
      regrey(b.x, b.y, b.r * .75);
    });
    if (!flower && Math.random() < LEVELS[lvl].flower * dt) flower = { x: 40 + Math.random() * (W - 80), y: 40 + Math.random() * (H - 80), r: 22, t: 0 };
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
  if (dare) {
    scrH.innerHTML = T('{by} scored <em>{s} points.</em>', { by: dare.by || T('A friend'), s: fmt(dare.s) });
    scrP.textContent = T('It starts with "{name}", grey. Bring the colour back and go further.', { name: LEVELS[0].name });
    scrBtn.textContent = T('Take the challenge');
  }
  const first = 0; hud();

  // ---------- share: the painting as you left it, your time, and a link that dares a friend ----------
  if (S) shareBtn.onclick = () => {
    const w = lastWin; if (!w || !shot) return;
    const L = w.L;
    S.open({
      title: T('Your painting, <em>your score.</em>'), lede: T('Send it to a friend. The link opens the game with your score to beat.'),
      kicker: T('Bring the colour back'), art: shot, fit: 'contain',
      head: [{ t: T('I scored') }, { t: T('{s} points.', { s: fmt(w.score) }), i: 1 }],
      sub: () => T('{name} by YASSIN, back in colour. Painting {k} of 20.', { name: L.name, k: w.lvl + 1 }),
      facts: n => [[T('Painting'), L.name], [T('Level'), (w.lvl + 1) + ' / ' + N], [T('Score'), fmt(w.score)], n ? [T('Saved by'), n] : null],
      foot: T('Can you beat it?'),
      url: n => new URL(`game.html?p=${encodeURIComponent(L.id)}&s=${w.score}${n ? '&by=' + encodeURIComponent(n) : ''}`, location.href).href,
      text: () => T('I brought the colour back to {k} of YASSIN\'s paintings and scored {s} points. Can you beat it?', { k: w.lvl + 1, s: fmt(w.score) }),
      file: 'yassin-' + L.name.toLowerCase().replace(/[^a-z]+/g, '-') + '.png',
      onClose: () => { if (NET && S.getName() && !w.sent) post(w); }
    });
  };

  // ---------- this week's board ----------
  const cols = document.getElementById('gCols');
  const api = (path, opt) => fetch(NET.url + '/rest/v1/' + path, Object.assign({}, opt, { headers: Object.assign({ apikey: NET.key, 'Content-Type': 'application/json' }, opt && opt.headers) }));
  function weekStart() { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString(); }
  function board() {
    if (!NET || !cols) return Promise.resolve([]);
    return api(`game_scores?select=name,score,level&score=not.is.null&created_at=gte.${weekStart()}&order=score.desc,created_at.asc&limit=1000`).then(r => r.ok ? r.json() : []).then(rows => {
      const me = S ? S.getName().toLowerCase() : '', seen = new Set();
      const top = rows.filter(r => !seen.has(r.name.toLowerCase()) && seen.add(r.name.toLowerCase())).slice(0, 10);
      cols.textContent = '';
      if (!top.length) { const p = document.createElement('p'); p.className = 'g-none'; p.textContent = T('No one yet this week. Be the first name here.'); cols.appendChild(p); return top; }
      [top.slice(0, 5), top.slice(5)].forEach((part, h) => {
        if (!part.length) return;
        const d = document.createElement('div'), ol = document.createElement('ol'); d.className = 'g-col'; ol.start = h * 5 + 1; ol.style.counterReset = 'r ' + h * 5;
        part.forEach(r => { const li = document.createElement('li'), a = document.createElement('span'), c = document.createElement('small'), b = document.createElement('b'); a.textContent = r.name; a.dir = 'auto'; c.textContent = (r.level + 1) + ' / ' + N; b.textContent = fmt(r.score); if (me && r.name.toLowerCase() === me) li.className = 'me'; li.append(a, c, b); ol.appendChild(li); });
        d.appendChild(ol); cols.appendChild(d);
      });
      return top;
    }).catch(() => []);
  }
  function post(w) {
    const name = S.getName(); if (!name || name.length < 2 || !w) return;
    w.sent = true; join.hidden = true;
    api('game_scores', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ level: w.lvl, secs: clamp(w.used, 5, 45), score: w.score, name }) }).then(r => r.ok ? board() : []).then(top => {
      const k = (top || []).findIndex(r => r.name.toLowerCase() === name.toLowerCase());
      if (k >= 0 && state === 'end' && !rank.textContent) rank.textContent = T("You are number {k} on this week's board.", { k: k + 1 });
    }).catch(() => {});
  }
  if (join) join.addEventListener('submit', e => {
    e.preventDefault();
    const n = S.cleanName(join.querySelector('input').value); if (n.length < 2 || !S.nameOk(n)) { rank.textContent = n.length < 2 ? '' : T('Please pick another name.'); join.querySelector('input').focus(); return; }
    S.setName(n); if (lastWin) post(lastWin);
  });
  board();
  // show the first painting, grey, behind the start card
  load(first).then(im => { if (state !== 'menu') return; img = im; layout(); g.drawImage(img, 0, 0, cv.width, cv.height); g.drawImage(cover, 0, 0); hudLvl.textContent = `${first + 1} / ${LEVELS.length} · ${LEVELS[first].name}`; });
  addEventListener('resize', () => { if (state === 'menu' && img) { layout(); g.drawImage(img, 0, 0, cv.width, cv.height); g.drawImage(cover, 0, 0); return; } if (state === 'play' && img) { const keep = cover, kg = grid, kl = left; const ow = cv.width, oh = cv.height; layout(); grid = kg; left = kl; cg.drawImage(keep, 0, 0, ow, oh, 0, 0, cv.width, cv.height); } });
})();
