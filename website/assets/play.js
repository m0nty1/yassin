/* two small things to do with the art, each ending in a card to keep:
   Works: three light questions that land on one painting. Clothing: put a look together from the painted pieces. */
(function () {
  const S = window.YShare; if (!S) return;
  const qs = new URLSearchParams(location.search);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  const jump = node => { if (typeof lenis !== 'undefined' && lenis && lenis.scrollTo) lenis.scrollTo(node, { offset: -70 }); else node.scrollIntoView({ behavior: 'smooth' }); };

  // ---------- Works: which painting is you? ----------
  const find = document.getElementById('find'), POOL = window.FIND_WORKS || [];
  if (find && POOL.length) {
    const QUIZ = [
      { q: T('Pick an hour.'), a: [T('First light'), T('Noon'), T('Sunset'), T('Late at night')] },
      { q: T('Where would you rather be right now?'), a: [[T('By the water'), 'places'], [T('In a garden'), 'flowers'], [T('Among old stones'), 'egypt'], [T('With people I love'), 'people']] },
      { q: T('Pick a word.'), a: [[T('Quiet'), null], [T('Wild'), 'animals'], [T('Dreaming'), 'dreams'], [T('Curious'), 'stories']] }
    ];
    const box = find.querySelector('.fd-box'), startBtn = find.querySelector('#fdStart');
    let step = 0, ans = [];
    const pick = () => {
      const cats = [QUIZ[1].a[ans[1]][1], QUIZ[2].a[ans[2]][1]].filter(Boolean);
      const list = POOL.filter(w => cats.includes(w.cat)), from = list.length ? list : POOL;
      return from[(ans[0] * 7 + ans[1] * 13 + ans[2] * 29) % from.length];
    };
    function ask() {
      box.textContent = '';
      const Q = QUIZ[step];
      box.append(el('small', 'fd-n', `${step + 1} of ${QUIZ.length}`), el('h3', 'fd-q', Q.q));
      const row = el('div', 'fd-a');
      Q.a.forEach((a, i) => { const b = el('button', 'btn', Array.isArray(a) ? a[0] : a); b.type = 'button'; b.onclick = () => { ans[step] = i; ++step < QUIZ.length ? ask() : result(pick(), true); }; row.appendChild(b); });
      box.appendChild(row);
    }
    function result(w, mine) {
      if (mine && window.YTrack) YTrack.ev('which_painting_result', { item_id: w.pid });
      box.textContent = '';
      const fig = el('figure', 'fd-res'), im = el('img'); im.src = w.src; im.alt = w.name; fig.appendChild(im);
      const side = el('div', 'fd-side');
      side.append(el('small', 'fd-n', mine ? T('Your painting') : T('A painting chosen for you')));
      const h = el('h3', 'fd-q'); h.append(T('It is') + ' ', el('em', '', w.name + '.')); side.appendChild(h);
      side.appendChild(el('p', 'fd-p', T('Painted by Yassin. Keep the card, or open the painting and read about it.')));
      const row = el('div', 'fd-a');
      const sh = el('button', 'btn fill', T('Share my painting')); sh.type = 'button';
      sh.onclick = () => loadImg(w.src).then(art => S.open({
        title: T('This one is <em>yours.</em>'), lede: T('Send it to a friend and ask which painting is theirs.'),
        kicker: T('Which painting is you?'), art, fit: 'contain',
        head: [{ t: T('My painting is') }, { t: w.name + '.', i: 1 }],
        sub: n => n ? T('Painted by YASSIN. Chosen for {name}.', { name: n }) : T('Painted by YASSIN.'),
        facts: n => [[T('Painting'), w.name], [T('Artist'), T('YASSIN')], n ? [T('Chosen for'), n] : null],
        foot: T('Which one is yours?'),
        url: () => new URL('works.html?find=' + encodeURIComponent(w.id), location.href).href,
        text: () => T('My painting is "{name}" by YASSIN. Which one is yours?', { name: w.name }),
        file: 'yassin-my-painting.png'
      }));
      const see = el('button', 'btn', T('See the painting')); see.type = 'button'; see.onclick = () => window.worksPv && window.worksPv(w.pid);
      const again = el('button', 'btn', mine ? T('Try again') : T('Find mine')); again.type = 'button'; again.onclick = () => { step = 0; ans = []; ask(); };
      if (mine) row.append(sh, see, again); else row.append(again, see);
      side.appendChild(row); box.append(fig, side);
    }
    if (startBtn) startBtn.onclick = () => { step = 0; ans = []; ask(); };
    // a friend's link shows their painting first, then asks for yours
    const sent = POOL.find(w => w.id === qs.get('find'));
    if (qs.has('find')) { if (sent) result(sent, false); setTimeout(() => jump(find), 600); }
    document.querySelectorAll('a[href="#find"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); jump(find); }));
  }

  // ---------- Clothing: put a look together ----------
  const look = document.getElementById('look'), L = window.LOOK || null;
  if (look && L) {
    const rows = [['top', T('Top')], ['bottom', T('Bottom')]], cur = { top: 0, bottom: 0 };
    const rnd = k => Math.floor(Math.random() * L[k].length);
    const from = (qs.get('look') || '').split('-');
    rows.forEach(([k], i) => { const j = L[k].findIndex(p => p.id === from[i]); cur[k] = j >= 0 ? j : rnd(k); });
    const ui = {};
    rows.forEach(([k, label]) => {
      const r = look.querySelector(`[data-row="${k}"]`), im = r.querySelector('img'), nm = r.querySelector('b');
      ui[k] = () => { const p = L[k][cur[k]]; im.src = p.src; im.alt = p.name; nm.textContent = p.name; };
      r.querySelectorAll('button').forEach(b => { b.onclick = () => { cur[k] = (cur[k] + +b.dataset.d + L[k].length) % L[k].length; ui[k](); }; });
      im.onclick = () => window.wearPv && window.wearPv(L[k][cur[k]].pid);
      ui[k]();
    });
    look.querySelector('#lkMix').onclick = () => rows.forEach(([k]) => { let j; do j = rnd(k); while (L[k].length > 1 && j === cur[k]); cur[k] = j; ui[k](); });
    look.querySelector('#lkShare').onclick = () => {
      const t = L.top[cur.top], b = L.bottom[cur.bottom];
      Promise.all([loadImg(t.src), loadImg(b.src)]).then(([a, c]) => {
        // the two pieces side by side on one sheet
        const cv = document.createElement('canvas'), W = 1200, H = 1300, g = cv.getContext('2d'), gap = 24, w = (W - gap) / 2;
        cv.width = W; cv.height = H; g.fillStyle = '#FAF7F0'; g.fillRect(0, 0, W, H);
        [a, c].forEach((im, i) => { const x = i * (w + gap), s = Math.max(w / im.naturalWidth, H / im.naturalHeight) * .84, dw = im.naturalWidth * s, dh = im.naturalHeight * s; g.save(); g.beginPath(); g.rect(x, 0, w, H); g.clip(); g.fillStyle = '#FFFFFF'; g.fillRect(x, 0, w, H); g.drawImage(im, x + (w - dw) / 2, (H - dh) / 2, dw, dh); g.restore(); });
        S.open({
          title: T('Your look, <em>painted by hand.</em>'), lede: T('Send it to a friend. The link opens the same two pieces, and they can put their own together.'),
          kicker: T('Paintings you can wear'), art: cv, fit: 'cover',
          head: [{ t: T('My look,') }, { t: T('painted by hand.'), i: 1 }],
          sub: n => n ? T('{top} with {bottom}. Put together by {name}.', { top: t.name, bottom: b.name, name: n }) : T('{top} with {bottom}.', { top: t.name, bottom: b.name }),
          facts: n => [[T('Top'), t.name], [T('Bottom'), b.name], n ? [T('Put together by'), n] : null],
          foot: T('Put yours together.'),
          url: () => new URL(`clothing.html?look=${t.id}-${b.id}`, location.href).href,
          text: () => T('My look from YASSIN: {top} with {bottom}. Every piece is painted by hand.', { top: t.name, bottom: b.name }),
          file: 'yassin-my-look.png'
        });
      });
    };
    if (qs.has('look')) { look.querySelector('.lk-l').textContent = T('A friend put this look together. Change it until it is yours.'); setTimeout(() => jump(look), 600); }
    document.querySelectorAll('a[href="#look"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); jump(look); }));
  }
})();
