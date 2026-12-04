(() => {
  // video tiles open in a player on the page
  const box = document.getElementById('ytBox');
  if (box && box.showModal) {
    const f = box.querySelector('.yt-f'), out = box.querySelector('.yt-out');
    document.querySelectorAll('.wall .vid').forEach(a => a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      f.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + a.dataset.yt + '?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Video"></iframe>';
      out.href = a.href;
      box.showModal();
    }));
    const close = () => { box.close(); };
    box.querySelector('.yt-x').addEventListener('click', close);
    box.addEventListener('click', e => { if (e.target === box) close(); });
    box.addEventListener('close', () => { f.innerHTML = ''; });
  }
  // a picture follows the mouse over the list
  const peek = document.getElementById('plPeek');
  if (!peek || matchMedia('(hover:none)').matches) return;
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
  const loop = () => { x += (tx - x) * .18; y += (ty - y) * .18; peek.style.left = x + 'px'; peek.style.top = y + 'px'; raf = Math.abs(tx - x) + Math.abs(ty - y) > .5 ? requestAnimationFrame(loop) : 0; };
  document.querySelectorAll('.pl a[data-img]').forEach(a => {
    a.addEventListener('mouseenter', e => { peek.src = a.dataset.img; x = tx = e.clientX + 150; y = ty = e.clientY; peek.classList.add('on'); });
    a.addEventListener('mousemove', e => { tx = e.clientX + 150; ty = e.clientY; if (!raf) raf = requestAnimationFrame(loop); });
    a.addEventListener('mouseleave', () => peek.classList.remove('on'));
  });
})();
(() => {
  // logo strip: moves by itself, and can be dragged, swiped or pushed with the arrows
  const lg = document.querySelector('.lg');
  if (!lg) return;
  lg.classList.add('js');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rows = [...lg.querySelectorAll('.lg-row')].map((el, i) => ({ el, tr: el.querySelector('.lg-track'), x: 0, v: 0, dir: i ? 1 : -1, push: 0, hold: false, half: 0 }));
  const measure = () => rows.forEach(r => { r.half = r.tr.scrollWidth / 2; });
  measure(); addEventListener('resize', measure); addEventListener('load', measure);
  const wrap = r => { if (!r.half) return; while (r.x <= -r.half) r.x += r.half; while (r.x > 0) r.x -= r.half; };
  rows.forEach(r => {
    if (r.dir > 0) r.x = -r.half / 2;
    let sx = 0, lx = 0, lt = 0, moved = 0, id = null;
    r.el.addEventListener('pointerdown', e => { id = e.pointerId; sx = lx = e.clientX; lt = performance.now(); moved = 0; r.hold = true; r.v = 0; r.push = 0; });
    addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - lx, now = performance.now();
      if (!moved && Math.abs(e.clientX - sx) > 5) { moved = 1; r.el.classList.add('drag'); try { r.el.setPointerCapture(id); } catch (_) {} }
      if (!moved) return;
      r.x += dx; r.v = dx / Math.max(1, now - lt) * 16; lx = e.clientX; lt = now; wrap(r);
    });
    const up = e => { if (e.pointerId !== id) return; id = null; r.hold = false; r.el.classList.remove('drag'); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    r.el.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    r.el.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); r.x -= e.deltaX; wrap(r); } }, { passive: false });
    r.el.addEventListener('mouseenter', () => { r.over = true; });
    r.el.addEventListener('mouseleave', () => { r.over = false; });
  });
  lg.querySelectorAll('.lg-nav button').forEach(b => b.addEventListener('click', () => {
    const d = +b.dataset.d; rows.forEach(r => { r.push += -d * Math.min(innerWidth * .5, 420); });
  }));
  const tick = () => {
    rows.forEach(r => {
      if (!r.hold) {
        const step = r.push * .08; r.push -= step; r.x += step;
        r.x += r.v; r.v *= .94;
        if (!calm && !r.over && Math.abs(r.v) < .3) r.x += r.dir * .35;
        wrap(r);
      }
      r.tr.style.transform = `translate3d(${r.x}px,0,0)`;
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
