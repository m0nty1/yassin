/* shared: smooth scroll, reveals, nav, lightbox */
gsap.registerPlugin(ScrollTrigger);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ lerp: .13, wheelMultiplier: 1.2, touchMultiplier: 1.3 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const nav = document.getElementById('nav');
const burger = nav.querySelector('.burger');
burger.addEventListener('click', () => {
  const o = nav.classList.toggle('open');
  burger.textContent = o ? 'Close' : 'Menu';
  o ? lenis && lenis.stop() : lenis && lenis.start();
});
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
