/* home: scroll through the film of seven paintings, frame by frame */
(function () {
  const small = Math.min(innerWidth, innerHeight) < 700 && (devicePixelRatio || 1) < 2.5 && innerWidth < 900;
  const DIR = 'film/seven/' + (small ? 'm/' : 'd/'), N = 60;
  // where each painting sits in the film (frame index)
  const CH = [0, 10, 26, 32, 37, 45, 52];
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  const film = document.querySelector('.film');
  const $ = id => document.getElementById(id);
  const intro = $('intro'), line = $('line'), label = $('label'), shade = $('shade'), load = $('load'), sL = $('sideL'), sR = $('sideR'), num = $('lblNum');

  const frames = new Array(N).fill(null);
  const src = i => DIR + String(i).padStart(3, '0') + '.jpg';
  function get(i) {
    return new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => { frames[i] = im; res(); }; im.onerror = res; im.src = src(i); });
  }
  get(0).then(() => { load.style.opacity = 0; need = true; });
  (async () => { const idx = [...Array(N).keys()].slice(1); for (let k = 0; k < idx.length; k += 6) await Promise.all(idx.slice(k, k + 6).map(get)); })();

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  let P = 0, cur = 0, need = true;
  function nearest(i) { for (let d = 0; d < N; d++) { if (frames[i - d]) return frames[i - d]; if (frames[i + d]) return frames[i + d]; } return null; }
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
    const A = frames[i] || nearest(i), B = frames[Math.min(i + 1, N - 1)];
    if (!A) return;
    cover(A, 1);
    if (B && a > 0.01 && B !== A) cover(B, a);
    ctx.globalAlpha = 1;
  }
  let lastCh = -1;
  function ui(p) {
    const o = 1 - clamp(p / .05, 0, 1);
    intro.style.opacity = o; sL.style.opacity = o; sR.style.opacity = o;
    const f = clamp(p / .9, 0, 1) * (N - 1);
    let ch = 0; CH.forEach((s, k) => { if (f >= s - .5) ch = k; });
    if (ch !== lastCh) { num.textContent = String(ch + 1).padStart(2, '0'); lastCh = ch; }
    label.style.opacity = clamp((p - .04) / .04, 0, 1) * (1 - clamp((p - .86) / .04, 0, 1));
    shade.style.opacity = clamp((p - .86) / .08, 0, .6);
    const lo = clamp((p - .9) / .06, 0, 1); line.style.opacity = lo; line.style.transform = `translateY(${(1 - lo) * 24}px)`;
    nav.classList.toggle('dark', p < 1);
    nav.classList.toggle('solid', p >= 1);
  }
  function tick() {
    requestAnimationFrame(tick);
    const target = clamp(P / .9, 0, 1) * (N - 1);
    const next = reduce ? target : cur + (target - cur) * .16;
    if (Math.abs(next - cur) > .001 || need) { cur = next; render(); need = false; }
  }
  addEventListener('resize', () => need = true);
  requestAnimationFrame(tick);
  ScrollTrigger.create({ trigger: film, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: s => { P = s.progress; ui(P); } });
  ScrollTrigger.create({ trigger: film, start: 'bottom top+=70', onToggle: s => nav.classList.toggle('solid', s.isActive) });
  ui(0);
})();
