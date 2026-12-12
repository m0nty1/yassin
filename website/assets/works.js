/* Works page: motion + mouse play (title, category previews, cards). Light: no libraries beyond gsap already on the page. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const T = document.getElementById('whT'), grid = document.getElementById('grid'), tabs = document.getElementById('filters');
  if (!T || !grid) return;
  const cards = [...grid.querySelectorAll('.card')];

  /* 1. Title: split into letters, rise in, then lean away from the mouse */
  const word = T.textContent.trim(); T.textContent = ''; T.setAttribute('aria-label', word);
  // Arabic letters join: each loose letter keeps its joined shape with an invisible joiner on the sides that touch
  const chars = [...word], AR = /[\u0600-\u06FF]/, NJ = 'اأإآءدذرزوؤة', Z = '\u200d';
  const shape = (ch, k) => !AR.test(ch) ? ch : (k > 0 && AR.test(chars[k - 1]) && !NJ.includes(chars[k - 1]) ? Z : '') + ch + (k < chars.length - 1 && AR.test(chars[k + 1]) && !NJ.includes(ch) ? Z : '');
  const L = chars.map((ch, k) => { const o = document.createElement('span'); o.className = 'wl'; o.setAttribute('aria-hidden', 'true'); const i = document.createElement('i'); i.textContent = shape(ch, k); o.appendChild(i); T.appendChild(o); return i; });
  if (!reduce) {
    gsap.from(L, { yPercent: 110, rotate: 6, duration: 1.3, ease: 'expo.out', stagger: .07, delay: .15, onComplete: () => T.querySelectorAll('.wl').forEach(w => w.classList.add('open')) });
    gsap.from('.wh-main .wh-l, .wh-main .wh-link', { opacity: 0, y: 24, duration: 1.1, ease: 'power3.out', stagger: .12, delay: .55 });
    gsap.from('.wh-tabs button, .wh-n', { opacity: 0, y: 14, duration: .8, ease: 'power3.out', stagger: .045, delay: .8 });
    // title drifts up and fades a little as you scroll into the paintings
    // scrolling breaks the word apart: each letter floats off at its own speed, like paint lifting off
    T.querySelectorAll('.wl').forEach((w, k) => gsap.to(w, { y: -60 - k * 38 - (k % 2) * 50, x: (k - 2) * 26, rotate: (k % 2 ? 1 : -1) * (6 + k * 3), opacity: 0, filter: 'blur(6px)', ease: 'none',
      scrollTrigger: { trigger: '.wh', start: 'top top', end: 'bottom 20%', scrub: .6 } }));
    gsap.to('.wh-sub', { y: -40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.wh', start: '20% top', end: 'bottom 30%', scrub: .6 } });
  }
  if (fine && !reduce) {
    let mx = -1e4, my = -1e4;
    const pos = L.map(() => ({ x: 0, y: 0, r: 0 }));
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
    (function lean() {
      requestAnimationFrame(lean);
      L.forEach((el, k) => {
        const b = el.parentNode.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
        const dx = cx - mx, dy = cy - my, d = Math.hypot(dx, dy), f = Math.max(0, 1 - d / 420);
        const p = pos[k], tx = dx / (d || 1) * f * 26, ty = dy / (d || 1) * f * 18, tr = (dx / (d || 1)) * f * -7;
        p.x += (tx - p.x) * .12; p.y += (ty - p.y) * .12; p.r += (tr - p.r) * .12;
        el.style.transform = `translate(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px) rotate(${p.r.toFixed(2)}deg)`;
      });
    })();

    /* 2. Hovering the title: a painting follows the mouse behind the letters and changes each time */
    const pics = cards.map(c => c.querySelector('img'));
    const ghost = document.createElement('div'); ghost.className = 'wh-ghost'; ghost.innerHTML = '<img alt="">';
    document.querySelector('.wh').appendChild(ghost);
    let gi = 0, gx = 0, gy = 0, tgx = 0, gy0 = 0, on = false;
    const wh = document.querySelector('.wh');
    const src = im => im.currentSrc || (im.srcset ? im.srcset.split(',')[0].trim().split(' ')[0] : im.src);
    const next = () => { ghost.firstChild.src = src(pics[gi++ % pics.length]); };
    let tick = 0;
    T.addEventListener('pointerenter', () => { next(); on = true; ghost.classList.add('on'); clearInterval(tick); tick = setInterval(next, 420); });
    T.addEventListener('pointerleave', () => { on = false; ghost.classList.remove('on'); clearInterval(tick); });
    T.addEventListener('pointermove', e => { const r = wh.getBoundingClientRect(); tgx = e.clientX - r.left; gy0 = e.clientY - r.top; });
    (function g() { requestAnimationFrame(g); gx += (tgx - gx) * .14; gy += (gy0 - gy) * .14; ghost.style.transform = `translate(${gx.toFixed(1)}px,${gy.toFixed(1)}px) translate(-50%,-50%) rotate(${((tgx - gx) * .05).toFixed(2)}deg)`; })();

    /* 3. Hovering a category: a small fan of its paintings follows the mouse */
    const fan = document.createElement('div'); fan.className = 'wh-fan'; fan.innerHTML = '<img alt=""><img alt=""><img alt="">';
    document.body.appendChild(fan);
    let fx = 0, fy = 0, tfx = 0, tfy = 0;
    tabs.addEventListener('pointerover', e => {
      const b = e.target.closest('button'); if (!b) return;
      const f = b.dataset.f, list = cards.filter(c => f === 'all' || c.dataset.c === f).slice(0, 3);
      fan.querySelectorAll('img').forEach((im, k) => { const s = list[k] && list[k].querySelector('img'); im.style.display = s ? '' : 'none'; if (s) im.src = s.currentSrc || s.src; });
      fan.classList.add('on');
    });
    tabs.addEventListener('pointerleave', () => fan.classList.remove('on'));
    tabs.addEventListener('pointermove', e => { tfx = e.clientX; tfy = e.clientY; });
    (function fl() { requestAnimationFrame(fl); fx += (tfx - fx) * .18; fy += (tfy - fy) * .18; fan.style.transform = `translate(${fx.toFixed(1)}px,${(fy + 34).toFixed(1)}px)`; })();

    /* 4. Cards lean toward the mouse, the picture slides the other way, a soft light follows */
    cards.forEach(c => {
      const p = c.querySelector('.pic');
      p.insertAdjacentHTML('beforeend', '<i class="shine" aria-hidden="true"></i>');
      p.addEventListener('pointermove', e => {
        const r = p.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        p.style.setProperty('--x', x.toFixed(3)); p.style.setProperty('--y', y.toFixed(3));
      });
      p.addEventListener('pointerleave', () => { p.style.setProperty('--x', 0); p.style.setProperty('--y', 0); });
    });

    /* magnetic link */
    const a = document.querySelector('.wh-link');
    a.addEventListener('pointermove', e => { const r = a.getBoundingClientRect(); gsap.to(a, { x: (e.clientX - r.left - r.width / 2) * .25, y: (e.clientY - r.top - r.height / 2) * .35, duration: .4 }); });
    a.addEventListener('pointerleave', () => gsap.to(a, { x: 0, y: 0, duration: .7, ease: 'elastic.out(1,.4)' }));
  }

  /* 3D canvases on the right: float, lean to the mouse, and fly apart as you scroll */
  const S = document.querySelector('#wh3d .s3');
  if (S) {
    const C = [...S.querySelectorAll('.cv')];
    const P = [[-125, -120, 50, -18, -4], [115, -135, -60, 24, 5], [5, 15, 150, -8, 2], [-150, 125, -80, 30, -6], [145, 120, 20, -26, 4], [25, -20, -190, 12, -2]];
    C.forEach((c, k) => c.style.setProperty('--k', k));
    let rx = 0, ry = 0, trx = 0, try_ = 0, prog = 0, t0 = performance.now();
    if (fine && !reduce) addEventListener('pointermove', e => { try_ = (e.clientX / innerWidth - .5) * 34; trx = (e.clientY / innerHeight - .5) * -22; });
    const wh = document.querySelector('.wh');
    const onScroll = () => { const r = wh.getBoundingClientRect(); prog = Math.min(1, Math.max(0, -r.top / (r.height * .8))); };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    (function spin(t) {
      requestAnimationFrame(spin);
      const s = reduce ? 0 : (t - t0) / 1000;
      rx += (trx - rx) * .06; ry += (try_ - ry) * .06;
      const e = prog * prog * (3 - 2 * prog);
      S.style.transform = `rotateX(${(rx + Math.sin(s * .4) * 4 + e * 25).toFixed(2)}deg) rotateY(${(ry + Math.sin(s * .25) * 10 + e * 70).toFixed(2)}deg)`;
      C.forEach((c, k) => {
        const [x, y, z, a, b] = P[k];
        const q = reduce ? 1 : Math.min(1, Math.max(0, (s - .3 - k * .1) / 1.6)), i = 1 - Math.pow(1 - q, 4);
        c.style.transform = `translate3d(${(x * (1 + e * 1.6)).toFixed(1)}px,${(y * (1 + e * 1.2) - e * 120).toFixed(1)}px,${(z * (1 + e * 3) + e * (k - 2.5) * 90 - (1 - i) * 700).toFixed(1)}px) rotateY(${(a + e * (k % 2 ? 60 : -60) + (1 - i) * 70).toFixed(1)}deg) rotateZ(${(b + e * (k - 2.5) * 12).toFixed(1)}deg)`;
        c.style.opacity = (i * (1 - Math.max(0, e - .55) / .45)).toFixed(3);
      });
    })(t0);
  }

  /* 5. Cards come in as you scroll, a few at a time */
  if (!reduce) ScrollTrigger.batch(cards, {
    start: 'top 94%', once: true,
    onEnter: b => gsap.fromTo(b, { opacity: 0, y: 60, rotate: () => gsap.utils.random(-2, 2) }, { opacity: 1, y: 0, rotate: 0, duration: 1.1, ease: 'power3.out', stagger: .08, overwrite: true })
  });

  /* 6. Changing category: count rolls, the new set rises in */
  const N = document.getElementById('whN');
  const q = document.getElementById('wq'), qx = document.getElementById('wqx'), sortSel = document.getElementById('wsort'), none = document.getElementById('wnone');

  /* 7. Search by name (English or Arabic), group, year or medium; and sort */
  if (q) {
    // the same letters however they are typed: no accents, no Arabic marks, one alef, one ya, one ha
    const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064B-\u0655\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
    const hay = new Map(cards.map(c => [c, norm(c.dataset.find)]));
    const settle = () => { gsap.set(cards.filter(c => !c.classList.contains('off') && !c.classList.contains('qoff')), { opacity: 1, y: 0, scale: 1, rotate: 0 }); if (window.ScrollTrigger) ScrollTrigger.refresh(); };
    let sent = 0;
    const apply = () => {
      const words = norm(q.value).split(' ').filter(Boolean); let n = 0;
      cards.forEach(c => { const hit = words.every(w => hay.get(c).includes(w)); c.classList.toggle('qoff', !hit); if (hit && !c.classList.contains('off')) n++; });
      N.textContent = n; none.hidden = n > 0; qx.hidden = !q.value;
      settle();
      clearTimeout(sent); if (words.length) sent = setTimeout(() => { if (window.YTrack) YTrack.ev('works_search', { found: n }); }, 1500);
    };
    q.addEventListener('input', apply);
    q.addEventListener('keydown', e => { if (e.key === 'Enter') q.blur(); if (e.key === 'Escape') { q.value = ''; apply(); } });
    qx.addEventListener('click', () => { q.value = ''; apply(); q.focus(); });
    document.getElementById('wreset').addEventListener('click', () => { q.value = ''; const all = tabs.querySelector('[data-f=all]'); if (all && !all.classList.contains('on')) all.click(); requestAnimationFrame(apply); });
    const hung = cards.slice(), rank = { available: 0, '': 1, collection: 2, sold: 3 };
    const name = c => c.querySelector('figcaption b').textContent;
    sortSel.addEventListener('change', () => {
      const k = sortSel.value, a = hung.slice();
      if (k === 'az') a.sort((x, y) => name(x).localeCompare(name(y), window.LANG || 'en'));
      if (k === 'new') a.sort((x, y) => +y.dataset.y - +x.dataset.y);
      if (k === 'avail') a.sort((x, y) => rank[x.dataset.st] - rank[y.dataset.st]);
      a.forEach(c => grid.appendChild(c));
      settle();
      if (window.YTrack) YTrack.ev('works_sort', { by: k });
    });
  }
  tabs.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const f = b.dataset.f, to = cards.filter(c => (f === 'all' || c.dataset.c === f) && !c.classList.contains('qoff')).length, from = +N.textContent, o = { v: from };
    if (none) none.hidden = to > 0;
    if (reduce) { N.textContent = to; return; }
    gsap.to(o, { v: to, duration: .6, ease: 'power2.out', onUpdate: () => N.textContent = Math.round(o.v) });
    requestAnimationFrame(() => {
      const shown = cards.filter(c => !c.classList.contains('off') && !c.classList.contains('qoff'));
      gsap.fromTo(shown.slice(0, 16), { opacity: 0, y: 40, scale: .97 }, { opacity: 1, y: 0, scale: 1, duration: .8, ease: 'power3.out', stagger: .04, overwrite: true });
      gsap.set(shown.slice(16), { opacity: 1, y: 0, scale: 1 });
      const top = document.querySelector('.wh-bar').getBoundingClientRect().top;
      if (top < 113) scrollTo({ top: scrollY + grid.getBoundingClientRect().top - 190, behavior: 'smooth' });
    });
  });
})();
