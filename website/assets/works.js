/* Works page: motion + mouse play (title, category previews, cards). Light: no libraries beyond gsap already on the page. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const T = document.getElementById('whT'), grid = document.getElementById('grid'), tabs = document.getElementById('filters');
  if (!T || !grid) return;
  const cards = [...grid.querySelectorAll('.card')];

  /* 1. Title: split into letters, rise in, then lean away from the mouse */
  const word = T.textContent.trim(); T.textContent = ''; T.setAttribute('aria-label', word);
  const L = [...word].map(ch => { const o = document.createElement('span'); o.className = 'wl'; o.setAttribute('aria-hidden', 'true'); const i = document.createElement('i'); i.textContent = ch; o.appendChild(i); T.appendChild(o); return i; });
  if (!reduce) {
    gsap.from(L, { yPercent: 110, rotate: 6, duration: 1.3, ease: 'expo.out', stagger: .07, delay: .15 });
    gsap.from('.wh-side > *', { opacity: 0, y: 24, duration: 1.1, ease: 'power3.out', stagger: .12, delay: .55 });
    gsap.from('.wh-tabs button, .wh-n', { opacity: 0, y: 14, duration: .8, ease: 'power3.out', stagger: .045, delay: .8 });
    // title drifts up and fades a little as you scroll into the paintings
    gsap.to(T, { yPercent: -18, opacity: .25, ease: 'none', scrollTrigger: { trigger: '.wh', start: 'top top', end: 'bottom top', scrub: true } });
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
    T.addEventListener('pointerenter', () => {
      const im = pics[gi++ % pics.length]; ghost.firstChild.src = im.currentSrc || im.src; on = true; ghost.classList.add('on');
    });
    T.addEventListener('pointerleave', () => { on = false; ghost.classList.remove('on'); });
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

  /* 5. Cards come in as you scroll, a few at a time */
  if (!reduce) ScrollTrigger.batch(cards, {
    start: 'top 94%', once: true,
    onEnter: b => gsap.fromTo(b, { opacity: 0, y: 60, rotate: () => gsap.utils.random(-2, 2) }, { opacity: 1, y: 0, rotate: 0, duration: 1.1, ease: 'power3.out', stagger: .08, overwrite: true })
  });

  /* 6. Changing category: count rolls, the new set rises in */
  const N = document.getElementById('whN');
  tabs.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const to = +b.dataset.n, from = +N.textContent, o = { v: from };
    if (reduce) { N.textContent = to; return; }
    gsap.to(o, { v: to, duration: .6, ease: 'power2.out', onUpdate: () => N.textContent = Math.round(o.v) });
    requestAnimationFrame(() => {
      const shown = cards.filter(c => !c.classList.contains('off'));
      gsap.fromTo(shown.slice(0, 16), { opacity: 0, y: 40, scale: .97 }, { opacity: 1, y: 0, scale: 1, duration: .8, ease: 'power3.out', stagger: .04, overwrite: true });
      gsap.set(shown.slice(16), { opacity: 1, y: 0, scale: 1 });
      const top = document.querySelector('.wh-bar').getBoundingClientRect().top;
      if (top < 113) scrollTo({ top: scrollY + grid.getBoundingClientRect().top - 190, behavior: 'smooth' });
    });
  });
})();
