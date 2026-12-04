/* home: the whole page lives inside the film of seven paintings */
(function () {
  const small = Math.min(innerWidth, innerHeight) < 700 && (devicePixelRatio || 1) < 2.5 && innerWidth < 900;
  const DIR = 'film/seven/' + (small ? 'm/' : 'd/'), N = 60;
  // frame where each painting starts; each one carries one part of the page
  const CH = [0, 10, 26, 32, 37, 45, 52, N - 1];
  const K = CH.length - 1;
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  const film = document.querySelector('.film');
  const load = document.getElementById('load');
  const panels = [...document.querySelectorAll('.pn')];
  const ticks = [...document.querySelectorAll('#ticks button')];
  const bar = document.querySelector('#prog i'), ring = document.querySelector('.stamp .ring');

  const frames = new Array(N).fill(null);
  const src = i => DIR + String(i).padStart(3, '0') + '.jpg';
  function get(i) {
    return new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => { frames[i] = im; res(); }; im.onerror = res; im.src = src(i); });
  }
  get(0).then(() => { load.style.opacity = 0; need = true; });
  (async () => { const idx = [...Array(N).keys()].slice(1); for (let k = 0; k < idx.length; k += 6) await Promise.all(idx.slice(k, k + 6).map(get)); })();

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  let P = 0, cur = 0, need = true;
  // every section gets the same scroll length, whatever its length in the film
  const frameAt = p => { const s = clamp(p, 0, .9999) * K, c = Math.floor(s); return CH[c] + (s - c) * (CH[c + 1] - CH[c]); };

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
    const s = clamp(p, 0, .9999) * K, ch = Math.floor(s), local = s - ch;
    const travel = innerHeight * (innerWidth < 761 ? .45 : .6);
    panels.forEach((el, i) => {
      let o = 0, y = travel;
      if (i === ch) {
        // the text rides the scroll: it comes up from below, passes, and leaves at the top
        const inn = i === 0 ? 1 : clamp((local - .02) / .2, 0, 1);
        const out = i === K - 1 ? 1 : 1 - clamp((local - .78) / .2, 0, 1);
        o = Math.min(inn, out);
        y = i === 0 ? -local * travel : i === K - 1 ? Math.max(0, .5 - local) * travel : (.5 - local) * travel;
      }
      el.style.opacity = o.toFixed(3);
      el.style.setProperty('--y', y.toFixed(1) + 'px');
      el.style.setProperty('--p', (i === ch ? local : 0).toFixed(3));
      el.classList.toggle('on', o > .5);
    });
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    if (ring) ring.setAttribute('transform', `rotate(${(p * 540).toFixed(1)} 200 200)`);
    if (ch !== lastCh) { ticks.forEach((t, i) => t.classList.toggle('on', i === ch)); lastCh = ch; }
    nav.classList.toggle('dark', p < 1);
    nav.classList.toggle('solid', p >= 1);
  }
  function tick() {
    requestAnimationFrame(tick);
    const target = frameAt(P);
    const next = reduce ? target : cur + (target - cur) * .24;
    if (Math.abs(next - cur) > .001 || need) { cur = next; render(); need = false; }
  }
  addEventListener('resize', () => need = true);
  requestAnimationFrame(tick);
  const st = ScrollTrigger.create({ trigger: film, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: s => { P = s.progress; ui(P); } });
  ScrollTrigger.create({ trigger: film, start: 'bottom top+=70', onToggle: s => nav.classList.toggle('solid', s.isActive) });
  ticks.forEach((t, i) => t.addEventListener('click', () => {
    const y = st.start + (st.end - st.start) * (i + (i === 0 ? 0 : .5)) / K;
    lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: 'smooth' });
  }));
  ui(0);
})();
