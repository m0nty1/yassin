/* Behind-the-painting pages: sideways strip of steps + click-to-load video */
(function () {
  var strip = document.getElementById('pjSteps');
  if (strip) {
    var down = false, x0 = 0, s0 = 0, moved = false;
    strip.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; moved = false; x0 = e.clientX; s0 = strip.scrollLeft; strip.classList.add('drag'); });
    window.addEventListener('pointermove', function (e) { if (!down) return; var d = e.clientX - x0; if (Math.abs(d) > 4) moved = true; strip.scrollLeft = s0 - d; });
    window.addEventListener('pointerup', function () { down = false; strip.classList.remove('drag'); });
    strip.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    strip.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      var max = strip.scrollWidth - strip.clientWidth, at = strip.scrollLeft;
      if ((e.deltaY > 0 && at < max - 1) || (e.deltaY < 0 && at > 1)) { strip.scrollLeft += e.deltaY; e.preventDefault(); e.stopPropagation(); }
    }, { passive: false });
    var steps = strip.querySelectorAll('.pj-step');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) en.target.classList.add('in'); }); }, { root: strip, threshold: .35 });
      steps.forEach(function (s) { io.observe(s); });
    } else steps.forEach(function (s) { s.classList.add('in'); });
  }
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
})();
