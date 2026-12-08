/* Story page: each chapter is pinned and played by the scroll */
(() => {
  document.body.classList.add('s-page');
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
  const ease = t => 1 - Math.pow(1 - t, 3);
  const mobile = matchMedia('(max-width:860px)').matches;
  const len = mobile ? '+=160%' : '+=220%';

  // the quote lights up word by word
  document.querySelectorAll('.s-q:not(.ph-q)').forEach(q => {
    q.innerHTML = q.textContent.split(/(\s+)/).map(w => /^\s+$/.test(w) ? w : `<span class="sw">${w}</span>`).join('');
  });
  const words = (sec, p) => {
    const ws = sec.querySelectorAll('.s-q .sw'), n = ws.length;
    ws.forEach((w, i) => w.classList.toggle('on', reduce || p * (n + 2) > i + 1));
  };

  // intro: the photo drifts away as the title lifts
  const bg = document.querySelector('.s-bg'), sin = document.querySelector('.s-in');
  if (!reduce) gsap.timeline({ scrollTrigger: { trigger: '.s-intro', start: 'top top', end: 'bottom top', scrub: true } })
    .to(bg, { scale: 1.15, yPercent: 12, ease: 'none' }, 0).to(sin, { yPercent: -30, opacity: 0, ease: 'none' }, 0);

  const pin = (sel, fn) => {
    const sec = document.querySelector(sel); if (!sec) return;
    const st = sec.querySelector('.stage');
    if (reduce) { fn(1, st, sec); return; }
    ScrollTrigger.create({ trigger: sec, start: 'top top', end: len, pin: st, scrub: true, onUpdate: s => fn(s.progress, st, sec) });
    fn(0, st, sec);
  };

  // 01: a small window opens until the field fills the screen
  pin('.ch1', (p, st, sec) => {
    const o = ease(seg(p, 0, .55));
    st.style.setProperty('--wx', (34 * (1 - o)).toFixed(2) + '%');
    st.style.setProperty('--wy', (30 * (1 - o)).toFixed(2) + '%');
    st.style.setProperty('--wr', (14 * (1 - o)).toFixed(1) + 'px');
    st.style.setProperty('--ws', (1.25 - .25 * o).toFixed(3));
    st.style.setProperty('--co', seg(p, .4, .55).toFixed(3));
    words(sec, seg(p, .45, .8));
    st.style.setProperty('--n', ease(seg(p, .62, .8)).toFixed(3));
    st.style.setProperty('--n2', ease(seg(p, .76, .92)).toFixed(3));
  });

  // 02: the road draws itself and the paper boat travels along it
  const stops = [...document.querySelectorAll('.ch2 .stop')];
  if (mobile) document.querySelector('.ch2 .road').setAttribute('preserveAspectRatio', 'none');
  const road = document.querySelector('.ch2 .r1'), boat = document.querySelector('.ch2 .boat'), svg = document.querySelector('.ch2 .road');
  pin('.ch2', (p, st, sec) => {
    const k = seg(p, .05, .95);
    st.style.setProperty('--p', k.toFixed(4));
    const L = road.getTotalLength(), pt = road.getPointAtLength(L * k), pt2 = road.getPointAtLength(Math.min(L, L * k + 4));
    const m = svg.getScreenCTM(), r = st.getBoundingClientRect();
    if (m) {
      const x = m.a * pt.x + m.c * pt.y + m.e - r.left, y = m.b * pt.x + m.d * pt.y + m.f - r.top;
      boat.style.setProperty('--bx', x + 'px'); boat.style.setProperty('--by', y + 'px');
      boat.style.setProperty('--br', (Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 57.3 * .5).toFixed(1) + 'deg');
      // each place is pinned on the road and wakes when the boat reaches it
      stops.forEach((s, i) => {
        const kk = +s.style.getPropertyValue('--k'), q = road.getPointAtLength(L * kk);
        const sx = m.a * q.x + m.c * q.y + m.e - r.left, sy = m.b * q.x + m.d * q.y + m.f - r.top;
        s.style.left = sx + 'px'; s.style.top = sy + 'px';
        s.classList.toggle('on', reduce || k > kk - .04);
      });
    }
    words(sec, seg(p, .1, .7));
  });

  // 03: each phrase lights up with its own picture, and the pictures pile up like prints
  const phs = [...document.querySelectorAll('.ch3 .ph')], surf = [...document.querySelectorAll('.surf figure')];
  pin('.ch3', (p, st) => {
    const n = surf.length, cur = reduce ? n : Math.floor(seg(p, .04, .82) * (n + 1));
    phs.forEach((s, i) => { s.classList.toggle('on', i < cur || reduce); s.classList.toggle('now', i === cur - 1 && i < n); });
    surf.forEach((f, i) => { f.classList.toggle('on', i < cur); f.classList.toggle('top', i === Math.min(cur, n) - 1); });
    st.style.setProperty('--a', seg(p, .84, .96).toFixed(3));
  });

  // 04: paintings come out of the dark toward you, and the dark lifts
  const tun = [...document.querySelectorAll('.tunnel figure')];
  const spots = tun.map((_, i) => { const a = i * 2.4; return [Math.cos(a) * (mobile ? 28 : 34), Math.sin(a) * (mobile ? 26 : 22)]; });
  pin('.ch4', (p, st, sec) => {
    st.style.setProperty('--l', ease(seg(p, .72, .9)).toFixed(3));
    tun.forEach((f, i) => {
      const z = -2600 + i * 380 + p * 3200, o = z > 520 ? 0 : clamp((z + 2600) / 900, 0, 1);
      f.style.transform = `translate(-50%,-50%) translate3d(${spots[i][0]}vw,${spots[i][1]}vh,${z}px)`;
      f.style.opacity = o.toFixed(3);
    });
    words(sec, seg(p, .05, .4));
    st.style.setProperty('--b', seg(p, .55, .85).toFixed(3));
  });

  // 05: the stack of drawings fans open, like files being leafed through
  const fs = [...document.querySelectorAll('.files figure')];
  pin('.ch5', (p, st, sec) => {
    const k = ease(seg(p, .15, .8)), n = fs.length;
    fs.forEach((f, i) => {
      const t = (i - (n - 1) / 2) / ((n - 1) / 2);
      f.style.setProperty('--fx', (t * (mobile ? 70 : 150) * k).toFixed(1));
      f.style.setProperty('--fy', (Math.abs(t) * 30 * k + (n - i) * -2).toFixed(1));
      f.style.setProperty('--fr', (t * 14 * k + (i % 2 ? 2 : -2)).toFixed(2));
    });
    words(sec, seg(p, 0, .5));
  });

  // 06: three small gifts rise into view, one after another
  const gifts = [...document.querySelectorAll('.ch6 .g')];
  pin('.ch6', (p, st, sec) => {
    words(sec, seg(p, 0, .35));
    gifts.forEach((g, i) => g.style.setProperty('--o', ease(seg(p, .25 + i * .2, .45 + i * .2)).toFixed(3)));
  });

  // 07: the line arrives one piece at a time
  const kin = [...document.querySelectorAll('.kin span')];
  pin('.ch7', (p, st) => {
    kin.forEach((s, i) => s.classList.toggle('on', reduce || p > .08 + i * .14));
    st.style.setProperty('--a', seg(p, .7, .9).toFixed(3));
  });

  // chapter rail follows the reader
  const rail = document.querySelector('.s-rail'), links = [...rail.querySelectorAll('a')];
  const secs = [...document.querySelectorAll('.ch')];
  const mark = () => {
    const mid = innerHeight / 2; let cur = -1;
    secs.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) cur = i; });
    rail.classList.toggle('on', cur >= 0);
    rail.classList.toggle('dark', cur === 1 || cur === 5 || (cur === 3 && secs[3].querySelector('.stage').style.getPropertyValue('--l') < .5));
    links.forEach((a, i) => a.classList.toggle('here', i === cur));
  };
  addEventListener('scroll', mark, { passive: true }); if (lenis) lenis.on('scroll', mark); mark();
  links.forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); const t = document.querySelector(a.getAttribute('href'));
    lenis ? lenis.scrollTo(t, { offset: 2 }) : t.scrollIntoView();
  }));

  // clips play when they come into view; one with sound at a time
  const vids = [...document.querySelectorAll('.clip video')];
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (!v.src && v.dataset.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
  }), { threshold: .4 });
  vids.forEach(v => io.observe(v));
  document.querySelectorAll('.clip .snd').forEach(b => b.addEventListener('click', () => {
    const v = b.closest('.ph').querySelector('video'), on = v.muted;
    vids.forEach(x => { x.muted = true; x.closest('.ph').querySelector('.snd').classList.remove('on'); });
    if (on) { v.muted = false; v.currentTime = 0; v.play().catch(() => {}); b.classList.add('on'); }
  }));
  // drag the reel with the mouse
  const reel = document.getElementById('reel');
  if (reel && matchMedia('(pointer:fine)').matches) {
    let down = false, sx = 0, sl = 0;
    reel.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; down = true; sx = e.clientX; sl = reel.scrollLeft; reel.style.scrollSnapType = 'none'; });
    addEventListener('pointerup', () => { down = false; reel.style.scrollSnapType = ''; });
    addEventListener('pointermove', e => { if (down) reel.scrollLeft = sl - (e.clientX - sx); });
  }

  // the documentary plays in place
  const fb = document.querySelector('.filmbox');
  if (fb) fb.addEventListener('click', () => {
    if (fb.querySelector('iframe')) return;
    fb.insertAdjacentHTML('beforeend', `<iframe src="https://www.youtube-nocookie.com/embed/${fb.dataset.yt}?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="The documentary"></iframe>`);
  });
  addEventListener('load', () => ScrollTrigger.refresh());
})();
