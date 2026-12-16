/* shared: smooth scroll, reveals, nav, lightbox */
gsap.registerPlugin(ScrollTrigger);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ lerp: .085, wheelMultiplier: 1, touchMultiplier: 1.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const nav = document.getElementById('nav');
const burger = nav.querySelector('.burger');
const setMenu = o => {
  nav.classList.toggle('open', o);
  document.documentElement.classList.toggle('menu-open', o);
  burger.textContent = o ? T('Close') : T('Menu');
  burger.setAttribute('aria-expanded', o);
  o ? lenis && lenis.stop() : lenis && lenis.start();
  wall(o);
};
burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
/* the menu is a gallery wall: framed pictures hang on wires, swing with the pointer, and the one you pick fills the screen */
function wall(o) {
  const ul = nav.querySelector('ul'); if (!ul) return;
  const W = wall, lis = [...ul.querySelectorAll('li[data-ar]')];
  if (!W.ready) {
    W.ready = true; W.items = lis.map(el => ({ el, ang: 0, vel: 0 })); W.mx = innerWidth / 2; W.my = innerHeight / 3; W.lv = 0; W.px = W.mx;
    addEventListener('pointermove', e => { W.mx = e.clientX; W.my = e.clientY; }, { passive: true });
    ul.addEventListener('pointerover', e => ul.classList.toggle('hov', !!e.target.closest('li[data-ar]')));
    ul.addEventListener('pointerleave', () => ul.classList.remove('hov'));
    addEventListener('resize', () => { if (nav.classList.contains('open')) W.layout(); });
    ul.addEventListener('click', e => {  // the picked frame is lifted off its wire, the rest fall from the wall, then the loader carries you over
      const a = e.target.closest('li[data-ar] a'); if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); if (ul.classList.contains('go')) return;
      const li = a.closest('li'), it = W.items.find(x => x.el === li);
      if (reduce) return go(a.href, 0);
      W.items.forEach((x, k) => x.el.style.setProperty('--k', Math.abs(k - W.items.indexOf(it))));
      li.classList.add('pick'); ul.classList.add('go'); if (it) it.vel += (it.ang > 0 ? 1 : -1) * 2.2;
      go(a.href, 520, 240);
    });
    W.layout = () => {
      ul.querySelectorAll('.rail,.sp').forEach(x => x.remove());
      const vw = innerWidth, vh = innerHeight, phone = vw < 700, rtl = document.dir === 'rtl';
      const ar = W.items.map(it => +it.el.dataset.ar || 1);
      const rail = y => { const rl = document.createElement('li'); rl.className = 'rail'; rl.setAttribute('aria-hidden', 'true'); rl.style.top = y + 'px'; ul.prepend(rl); };
      if (phone) {
        // phones: a small salon wall, two frames per rail, all seven on one screen (scrolls only on very short screens)
        const rows = [[0, 1], [2, 3], [4, 5], [6]], top0 = 104, lab = 50, hang = 26, pad = 14, side = 18, socH = 44;
        const colW = (vw - side * 3) / 2;
        const rowH = Math.max(84, Math.min(200, (vh - top0 - pad - socH - rows.length * (lab + hang)) / rows.length));
        rows.forEach((row, ri) => {
          const y = top0 + ri * (rowH + lab + hang); rail(y);
          row.forEach((i, k) => {
            const h = Math.min(rowH, colW / ar[i]), w = h * ar[i];
            const cx = row.length === 1 ? vw / 2 : side + colW / 2 + k * (colW + side);
            const x = rtl ? vw - cx - w / 2 : cx - w / 2;
            W.items[i].el.style.cssText = `left:${x}px;top:${y + hang}px;width:${w}px;height:${h}px;--wire:${hang - 2}px`;
          });
        });
        const sp = document.createElement('li'); sp.className = 'sp'; sp.setAttribute('aria-hidden', 'true');
        const soc = ul.querySelector('.soc'), sy = top0 + rows.length * (rowH + lab + hang) + 4;
        if (soc) soc.style.top = Math.max(sy, vh - socH - 4) + 'px';
        sp.style.top = Math.max(sy, vh - socH - 4) + socH + 'px'; ul.append(sp);
        return;
      }
      const rows = [[0, 1, 2, 3], [4, 5, 6]];
      const railY = vh * .6 - 40;
      rail(railY);
      rows.forEach((row, ri) => {
        const gap = Math.max(46, vw * .045), avail = vw * .86 - gap * (row.length - 1);
        const h = Math.min(vh * (ri ? .22 : .23), avail / row.reduce((s, i) => s + ar[i], 0));
        const total = row.reduce((s, i) => s + ar[i] * h, 0) + gap * (row.length - 1);
        let x = (vw - total) / 2;
        const top = ri ? vh * .6 : vh * .16;
        row.forEach((i, k) => {
          const w = ar[i] * h, yj = k % 2 ? vh * .025 : -vh * .01, el = W.items[i].el;
          const left = rtl ? vw - x - w : x;
          el.style.cssText = `left:${left}px;top:${top + yj}px;width:${w}px;height:${h}px;--wire:${ri ? top + yj - railY + 2 : top + yj - 10}px`;
          x += w + gap;
        });
      });
    };
    W.tick = () => {
      if (!nav.classList.contains('open')) { W.raf = 0; return; }
      const v = W.mx - W.px; W.px = W.mx; W.lv += (v - W.lv) * .2;
      const fine = matchMedia('(hover:hover)').matches, rx = fine ? (W.my / innerHeight - .5) * -4 : 0, ry = fine ? (W.mx / innerWidth - .5) * 6 : 0;
      for (const it of W.items) {
        const r = it.el.getBoundingClientRect(), near = Math.max(0, 1 - Math.abs(W.mx - (r.left + r.width / 2)) / (innerWidth * .35));
        it.vel += -it.ang * .045 + W.lv * near * .012; it.vel *= .93; it.ang += it.vel;
        it.el.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) rotate(${it.ang}deg)`;
      }
      if (fine) { ul.style.setProperty('--lx', W.mx + 'px'); ul.style.setProperty('--ly', W.my + 'px'); }
      W.raf = requestAnimationFrame(W.tick);
    };
  }
  if (!o) return;
  ul.querySelectorAll('img[data-src]').forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
  ul.classList.remove('go'); ul.querySelectorAll('.pick').forEach(x => x.classList.remove('pick'));
  lis.forEach(li => prefetch(li.querySelector('a').href));
  W.layout();
  if (reduce) return;
  W.items.forEach((it, k) => { it.ang = (k % 2 ? 1 : -1) * (7 + Math.random() * 5); it.vel = 0; });
  if (!W.raf) W.raf = requestAnimationFrame(W.tick);
}
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) setMenu(false); });
addEventListener('pageshow', () => { setMenu(false); const ul = nav.querySelector('ul'); ul && ul.classList.remove('go'); });  // coming back with the browser's Back button
/* page to page: the loader fades in over the old page and is already there when the new one starts */
const seen = new Set([location.href.split('#')[0]]);
function prefetch(h) {
  h = h.split('#')[0]; if (seen.has(h)) return; seen.add(h);
  const l = document.createElement('link'); l.rel = 'prefetch'; l.href = h; document.head.append(l);
}
function go(href, wait = 260, fadeAt = 0) {
  let L = document.querySelector('.pgl');
  if (!L && window.PGL) {
    const box = document.createElement('div'); box.innerHTML = window.PGL;
    L = box.firstChild; L.removeAttribute('id'); L.classList.add('in'); document.body.append(L);
  }
  if (!L) { location.href = href; return; }
  setTimeout(() => { L.offsetWidth; L.classList.add('on'); }, fadeAt);
  setTimeout(() => { location.href = href; }, wait);
}
const inner = a => a && a.href && !a.target && !a.hasAttribute('download') && a.origin === location.origin && /\.html$|\/$/.test(a.pathname) && !(a.pathname === location.pathname && a.hash);
document.addEventListener('pointerover', e => { const a = e.target.closest && e.target.closest('a'); if (inner(a)) prefetch(a.href); }, { passive: true });
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a');
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !inner(a)) return;
  if (a.href.split('#')[0] === location.href.split('#')[0]) return;
  e.preventDefault(); go(a.href);
});
matchMedia('(min-width:861px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
if (!document.querySelector('.film')) {
  const solid = () => nav.classList.toggle('solid', scrollY > 30);
  addEventListener('scroll', solid, { passive: true }); solid();
}
function reveal(root = document) {
  if (reduce) return;
  root.querySelectorAll('.rv').forEach(el => gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
}
function cardsIn(sel) {
  if (reduce) return;
  document.querySelectorAll(sel).forEach((el, i) => gsap.from(el, { opacity: 0, y: 50, duration: 1, ease: 'power3.out', delay: (i % 4) * .07, scrollTrigger: { trigger: el, start: 'top 94%' } }));
}
reveal();

/* lightbox: items = [{src, back?, title, cat, rows:[[k,v]], ask}] */
function lightbox(items) {
  const lb = document.getElementById('lb'); if (!lb) return () => {};
  const img = lb.querySelector('#lbImg'), wrap = lb.querySelector('#lbImgWrap'), thumbs = lb.querySelector('.thumbs');
  const close = () => { lb.classList.remove('open'); img.style.transform = ''; lenis && lenis.start(); };
  lb.querySelector('.close').onclick = close;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  wrap.addEventListener('mousemove', e => { const r = wrap.getBoundingClientRect(); img.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; img.style.transform = 'scale(2.2)'; });
  wrap.addEventListener('mouseleave', () => img.style.transform = '');
  return i => {
    const it = items[i];
    img.src = it.src; img.alt = it.title;
    lb.querySelector('#lbTitle').textContent = it.title;
    lb.querySelector('#lbCat').textContent = it.cat;
    lb.querySelector('dl').innerHTML = it.rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
    thumbs.innerHTML = it.back ? [it.src, it.back].map(s => `<img src="${s}" alt="">`).join('') : '';
    thumbs.querySelectorAll('img').forEach(t => t.onclick = () => img.src = t.src);
    lb.querySelector('#lbAsk').href = 'https://instagram.com/yassindraws';
    lb.classList.add('open'); lenis && lenis.stop();
  };
}

/* marks: the scene logo drifts a little toward the pointer and fades in when it arrives */
(() => {
  // the menu logo never repeats the icon of the scene on screen
  const lg = document.querySelector('.nav .lg'), scenes = [...document.querySelectorAll('[data-mk]')];
  if (lg && scenes.length) {
    const cuts = [...lg.children];
    const sync = () => {
      let el = document.querySelector('.pn.on [data-mk], .pn.on[data-mk]');
      if (!el && !document.querySelector('.film .pn')) el = scenes.find(s => { const r = s.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; });
      const k = el ? el.dataset.mk : '';
      if ((lg.dataset.skip || '') === k) return;
      if (!k) { delete lg.dataset.skip; cuts.forEach(c => c.classList.remove('a', 'b', 'x')); return; }
      lg.dataset.skip = k; let n = 0;
      cuts.forEach(c => { const x = c.classList.contains(k); c.classList.remove('a', 'b', 'x'); c.classList.add(x ? 'x' : (n++ ? 'b' : 'a')); });
    };
    sync(); setInterval(sync, 300);
  }
  const cr = document.querySelector('.credit');
  if (cr) { const co = new IntersectionObserver(es => { if (es[0].isIntersecting) { cr.classList.add('go'); co.disconnect(); } }, { threshold: 1 }); co.observe(cr); }
  const duos = document.querySelectorAll('.duo.big');
  if (duos.length) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .3 });
    duos.forEach(d => io.observe(d));
  }
  const marks = [...document.querySelectorAll('.duo.big .ic')];
  if (!marks.length || reduce || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  let px = 0, py = 0, queued = false;
  const lean = () => {
    queued = false;
    for (const t of marks) {
      const r = t.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const dx = (px - (r.left + r.width / 2)) / innerWidth, dy = (py - (r.top + r.height / 2)) / innerHeight;
      t.style.setProperty('--mx', (dx * 14).toFixed(1) + 'px');
      t.style.setProperty('--my', (dy * 14).toFixed(1) + 'px');
      t.style.setProperty('--mr', (dx * 3).toFixed(2) + 'deg');
    }
  };
  addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; if (!queued) { queued = true; requestAnimationFrame(lean); } }, { passive: true });
})();
