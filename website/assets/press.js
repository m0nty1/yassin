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
