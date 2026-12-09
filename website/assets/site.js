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
  burger.textContent = o ? 'Close' : 'Menu';
  burger.setAttribute('aria-expanded', o);
  o ? lenis && lenis.stop() : lenis && lenis.start();
};
burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.querySelectorAll('ul a').forEach(a => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) setMenu(false); });
addEventListener('pageshow', () => setMenu(false));  // coming back with the browser's Back button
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

/* marks: canvases catch the light from the pointer and lean toward it; pairs fade in when they arrive */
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
  const duos = document.querySelectorAll('.duo.big');
  if (duos.length) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .3 });
    duos.forEach(d => io.observe(d));
  }
  const tiles = [...document.querySelectorAll('.ic.tile')];
  if (!tiles.length || reduce || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  let px = 0, py = 0, queued = false;
  const paint = () => {
    queued = false;
    for (const t of tiles) {
      const r = t.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const dx = (px - (r.left + r.width / 2)) / innerWidth, dy = (py - (r.top + r.height / 2)) / innerHeight;
      t.style.setProperty('--lx', (50 + dx * 160).toFixed(1) + '%');
      t.style.setProperty('--ly', (50 + dy * 160).toFixed(1) + '%');
      t.style.setProperty('--ry', (dx * 16).toFixed(2) + 'deg');
      t.style.setProperty('--rx', (-dy * 16).toFixed(2) + 'deg');
    }
  };
  addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; if (!queued) { queued = true; requestAnimationFrame(paint); } }, { passive: true });
})();
