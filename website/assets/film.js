/* home: scroll through the film of the painting, frame by frame */
(function () {
  const MODES = {
    whale: { dir: 'film/whale/', n: 48, title: 'The Whale', bg: '#EAE7DE', skip: [20] },
    boat: { dir: 'film/boat/', n: 48, title: 'Paper Boat', bg: '#D8D2C8', skip: [16, 17, 18, 19] }
  };
  const q = new URLSearchParams(location.search).get('hero');
  const key = q === 'boat' ? 'boat' : 'whale';
  const M = MODES[key];
  document.querySelectorAll('#switch a').forEach(a => a.classList.toggle('on', a.dataset.m === key));
  document.getElementById('lblTitle').textContent = M.title;
  const stage = document.getElementById('stage'); stage.style.background = M.bg;
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  const film = document.querySelector('.film');
  const $ = id => document.getElementById(id);
  const intro = $('intro'), line = $('line'), label = $('label'), shade = $('shade'), load = $('load'), sL = $('sideL'), sR = $('sideR');

  // frames (a few transition frames are left out so the move stays clean)
  const order = []; for (let i = 0; i < M.n; i++) if (!M.skip.includes(i)) order.push(i);
  const frames = order.map(() => null);
  const src = i => M.dir + String(order[i]).padStart(3, '0') + '.jpg';
  let loaded = 0;
  function get(i) {
    return new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => { frames[i] = im; loaded++; res(); }; im.onerror = res; im.src = src(i); });
  }
  get(0).then(() => { load.style.opacity = 0; need = true; });
  (async () => { const idx = [...order.keys()].slice(1); for (let k = 0; k < idx.length; k += 6) await Promise.all(idx.slice(k, k + 6).map(get)); })();

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  let P = 0, cur = 0, need = true;
  function nearest(i) { for (let d = 0; d < frames.length; d++) { if (frames[i - d]) return frames[i - d]; if (frames[i + d]) return frames[i + d]; } return null; }
  function cover(im, alpha) {
    const W = cv.width, H = cv.height, s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.globalAlpha = alpha; ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  }
  function render() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    ctx.imageSmoothingQuality = 'high';
    const i = Math.floor(cur), a = cur - i;
    const A = frames[i] || nearest(i), B = frames[Math.min(i + 1, frames.length - 1)];
    if (!A) return;
    cover(A, 1);
    if (B && a > 0.01 && B !== A) cover(B, a);
    ctx.globalAlpha = 1;
  }
  function ui(p) {
    const o = 1 - clamp(p / .08, 0, 1);
    intro.style.opacity = o; sL.style.opacity = o; sR.style.opacity = o;
    $('switch').style.opacity = o; $('switch').style.pointerEvents = o > .5 ? 'auto' : 'none';
    label.style.opacity = clamp((p - .32) / .08, 0, 1) * (1 - clamp((p - .62) / .08, 0, 1));
    shade.style.opacity = clamp((p - .3) / .3, 0, .55) + clamp((p - .78) / .12, 0, .45);
    const lo = clamp((p - .8) / .1, 0, 1); line.style.opacity = lo; line.style.transform = `translateY(${(1 - lo) * 24}px)`;
    nav.classList.toggle('dark', p > .25 && p < 1);
    nav.classList.toggle('solid', p >= 1);
  }
  function tick() {
    requestAnimationFrame(tick);
    const target = clamp(P / .86, 0, 1) * (frames.length - 1);
    const next = reduce ? target : cur + (target - cur) * .18;
    if (Math.abs(next - cur) > .001 || need) { cur = next; render(); need = false; }
  }
  addEventListener('resize', () => need = true);
  requestAnimationFrame(tick);
  ScrollTrigger.create({ trigger: film, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: s => { P = s.progress; ui(P); } });
  ScrollTrigger.create({ trigger: film, start: 'bottom top+=70', onToggle: s => nav.classList.toggle('solid', s.isActive) });
  ui(0);
  if (lenis) document.querySelectorAll('#switch a').forEach(a => a.addEventListener('click', () => lenis.stop()));
})();
