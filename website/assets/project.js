/* Project pages: opening reveal, word-by-word story, pinned sideways process, drifting gallery, lightbox, video */
(function () {
  var R = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mm = gsap.matchMedia();
  var stage = document.querySelector('.px-stage');

  // title: split into letters, keep words together
  var h1 = document.querySelector('.px-title h1');
  if (h1 && !R) {
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
            var wd = document.createElement('span'); wd.style.display = 'inline-block'; wd.style.whiteSpace = 'nowrap';
            w.split('').forEach(function (c) { var s = document.createElement('span'); s.className = 'ch'; s.textContent = c; wd.appendChild(s); });
            frag.appendChild(wd);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(h1);
    gsap.from(h1.querySelectorAll('.ch'), { yPercent: 110, opacity: 0, rotate: 6, duration: 1.1, ease: 'expo.out', stagger: .022, delay: .25 });
    gsap.from('.px-title .kicker, .px-meta', { opacity: 0, y: 20, duration: 1, ease: 'power3.out', delay: .15, stagger: .1 });
  }

  // hero: the picture opens from a frame into the full screen, then drifts away
  if (stage && !R) {
    var cover = stage.querySelector('.px-cover'), img = cover.querySelector('img');
    gsap.fromTo(cover, { clipPath: 'inset(16% 22% 16% 22% round 6px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.8, ease: 'expo.inOut', delay: .05 });
    gsap.fromTo(img, { scale: 1.35 }, { scale: 1.05, duration: 2.2, ease: 'expo.out', delay: .05 });
    gsap.to(img, { yPercent: 14, scale: 1.18, ease: 'none', scrollTrigger: { trigger: '.px-hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.px-title', { yPercent: -40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.px-hero', start: 'top top', end: '70% top', scrub: true } });
  }

  // story: words light up as you read
  var lede = document.getElementById('pxLede');
  if (lede && !R) {
    var ws = lede.querySelectorAll('.w');
    ScrollTrigger.create({ trigger: lede, start: 'top 80%', end: 'bottom 45%', scrub: true,
      onUpdate: function (st) { var k = Math.round(st.progress * ws.length); ws.forEach(function (w, i) { w.classList.toggle('on', i < k); }); } });
  } else if (lede) lede.querySelectorAll('.w').forEach(function (w) { w.classList.add('on'); });

  // process: pinned, moves sideways while you scroll down (desktop)
  var rail = document.getElementById('pxRail'), bar = document.getElementById('pxBar'), now = document.getElementById('pxNow');
  var steps = rail ? rail.querySelectorAll('.px-step') : [];
  if (rail && !R) {
    mm.add('(min-width: 901px)', function () {
      var dist = function () { return Math.max(0, rail.scrollWidth - innerWidth); };
      var tw = gsap.to(rail, { x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: { trigger: '#pxTrack', start: 'top top', end: function () { return '+=' + dist(); }, pin: '.px-pin', scrub: .8, invalidateOnRefresh: true,
          onUpdate: function (st) {
            if (bar) bar.style.transform = 'scaleX(' + st.progress + ')';
            var c = innerWidth / 2, best = 0, bd = 1e9;
            steps.forEach(function (s, i) { var r = s.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - c); if (d < bd) { bd = d; best = i; } });
            if (now) now.textContent = String(best + 1).padStart(2, '0');
          } } });
      steps.forEach(function (s) {
        var im = s.querySelector('img');
        gsap.fromTo(im, { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: s, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
        gsap.from(s.querySelector('figcaption'), { opacity: 0, y: 24, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: s, containerAnimation: tw, start: 'left 80%' } });
      });
    });
    mm.add('(max-width: 900px)', function () {
      steps.forEach(function (s) {
        gsap.from(s.querySelector('.px-ph'), { clipPath: 'inset(100% 0 0 0)', duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 88%' } });
      });
    });
  }

  // gallery: columns drift at different speeds, photos unveil from the bottom
  var cols = document.querySelectorAll('.px-col');
  if (cols.length && !R) {
    mm.add('(min-width: 901px)', function () {
      var sp = [-60, 70, -20];
      cols.forEach(function (c, i) { gsap.fromTo(c, { y: -sp[i] }, { y: sp[i], ease: 'none', scrollTrigger: { trigger: '.px-cols', start: 'top bottom', end: 'bottom top', scrub: true } }); });
    });
    document.querySelectorAll('.px-gi').forEach(function (g) {
      gsap.fromTo(g, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: g, start: 'top 92%' } });
      gsap.fromTo(g.querySelector('img'), { scale: 1.25 }, { scale: 1, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: g, start: 'top 92%' } });
    });
  }

  // next project: picture settles as it comes up
  var nx = document.querySelector('.px-next img');
  if (nx && !R) gsap.fromTo(nx, { scale: 1.2, yPercent: -8 }, { scale: 1, yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.px-next', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  if (!R) gsap.from('.px-nt b', { yPercent: 60, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.px-next', start: 'top 60%' } });

  // section headings: reuse the site's word blur
  document.querySelectorAll('.px .split').forEach(function (el) {
    if (!el.querySelector('.w')) {
      var html = el.innerHTML.replace(/(<[^>]+>)|([^<\s]+)/g, function (m, tag, w) { return tag ? tag : '<span class="w">' + w + '</span>'; });
      el.innerHTML = html;
      el.querySelectorAll('.w').forEach(function (w, i) { w.style.transitionDelay = (i * .06) + 's'; });
    }
    if (R) { el.classList.add('in'); return; }
    ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: function () { el.classList.add('in'); } });
  });

  // lightbox over every photo on the page
  var L = window.PX || [], lb = document.getElementById('pxLb');
  if (lb && L.length) {
    var li = lb.querySelector('#pxLbImg'), ln = lb.querySelector('#pxLbN'), lc = lb.querySelector('#pxLbC'), at = 0;
    var show = function (i) {
      at = (i + L.length) % L.length;
      li.classList.add('out');
      setTimeout(function () { li.src = L[at].src; li.alt = L[at].cap; ln.textContent = String(at + 1).padStart(2, '0') + ' / ' + String(L.length).padStart(2, '0'); lc.textContent = L[at].cap; }, 180);
      li.onload = function () { li.classList.remove('out'); };
    };
    var open = function (i) { lb.hidden = false; requestAnimationFrame(function () { lb.classList.add('open'); }); show(i); (typeof lenis !== 'undefined' && lenis && lenis.stop()); };
    var close = function () { lb.classList.remove('open'); setTimeout(function () { lb.hidden = true; }, 350); (typeof lenis !== 'undefined' && lenis && lenis.start()); };
    var dragged = false, dx0 = 0;
    document.querySelectorAll('.px-step, .px-g').forEach(function (f) {
      f.addEventListener('pointerdown', function (e) { dx0 = e.clientX; dragged = false; });
      f.addEventListener('pointerup', function (e) { if (Math.abs(e.clientX - dx0) > 8) dragged = true; });
      f.addEventListener('click', function () { if (!dragged) open(+f.dataset.i); });
    });
    lb.querySelector('.px-x').onclick = close;
    lb.querySelector('.px-pv').onclick = function () { show(at - 1); };
    lb.querySelector('.px-nx2').onclick = function () { show(at + 1); };
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') show(at + 1); else if (e.key === 'ArrowLeft') show(at - 1);
    });
    var tx = 0;
    lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { var d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) show(at + (d < 0 ? 1 : -1)); });
  }

  // video: loads only when asked
  var frame = document.getElementById('pjFrame');
  document.querySelectorAll('.pj-reel').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.pj-reel').forEach(function (o) { o.classList.toggle('on', o === b); });
      var href = encodeURIComponent('https://www.facebook.com/reel/' + b.dataset.reel + '/');
      frame.innerHTML = '<iframe src="https://www.facebook.com/plugins/video.php?href=' + href + '&show_text=false&width=360" title="Video" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe>';
      frame.hidden = false;
      frame.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });
  addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
