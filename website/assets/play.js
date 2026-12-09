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
      { q: 'Pick an hour.', a: ['First light', 'Noon', 'Sunset', 'Late at night'] },
      { q: 'Where would you rather be right now?', a: [['By the water', 'places'], ['In a garden', 'flowers'], ['Among old stones', 'egypt'], ['With people I love', 'people']] },
      { q: 'Pick a word.', a: [['Quiet', null], ['Wild', 'animals'], ['Dreaming', 'dreams'], ['Curious', 'stories']] }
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
      box.textContent = '';
      const fig = el('figure', 'fd-res'), im = el('img'); im.src = w.src; im.alt = w.name; fig.appendChild(im);
      const side = el('div', 'fd-side');
      side.append(el('small', 'fd-n', mine ? 'Your painting' : 'A painting chosen for you'));
      const h = el('h3', 'fd-q'); h.append('It is ', el('em', '', w.name + '.')); side.appendChild(h);
      side.appendChild(el('p', 'fd-p', 'Painted by Yassin. Keep the card, or open the painting and read about it.'));
      const row = el('div', 'fd-a');
      const sh = el('button', 'btn fill', 'Share my painting'); sh.type = 'button';
      sh.onclick = () => loadImg(w.src).then(art => S.open({
        title: 'This one is <em>yours.</em>', lede: 'Send it to a friend and ask which painting is theirs.',
        kicker: 'Which painting is you?', art, fit: 'contain',
        head: [{ t: 'My painting is' }, { t: w.name + '.', i: 1 }],
        sub: n => `Painted by YASSIN${n ? '. Chosen for ' + n : ''}.`,
        facts: n => [['Painting', w.name], ['Artist', 'YASSIN'], n ? ['Chosen for', n] : null],
        foot: 'Which one is yours?',
        url: () => new URL('works.html?find=' + encodeURIComponent(w.id), location.href).href,
        text: () => `My painting is "${w.name}" by YASSIN. Which one is yours?`,
        file: 'yassin-my-painting.png'
      }));
      const see = el('button', 'btn', 'See the painting'); see.type = 'button'; see.onclick = () => window.worksPv && window.worksPv(w.pid);
      const again = el('button', 'btn', mine ? 'Try again' : 'Find mine'); again.type = 'button'; again.onclick = () => { step = 0; ans = []; ask(); };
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
    const rows = [['top', 'Top'], ['bottom', 'Bottom']], cur = { top: 0, bottom: 0 };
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
          title: 'Your look, <em>painted by hand.</em>', lede: 'Send it to a friend. The link opens the same two pieces, and they can put their own together.',
          kicker: 'Paintings you can wear', art: cv, fit: 'cover',
          head: [{ t: 'My look,' }, { t: 'painted by hand.', i: 1 }],
          sub: n => `${t.name} with ${b.name}${n ? '. Put together by ' + n : ''}.`,
          facts: n => [['Top', t.name], ['Bottom', b.name], n ? ['Put together by', n] : null],
          foot: 'Put yours together.',
          url: () => new URL(`clothing.html?look=${t.id}-${b.id}`, location.href).href,
          text: () => `My look from YASSIN: ${t.name} with ${b.name}. Every piece is painted by hand.`,
          file: 'yassin-my-look.png'
        });
      });
    };
    if (qs.has('look')) { look.querySelector('.lk-l').textContent = 'A friend put this look together. Change it until it is yours.'; setTimeout(() => jump(look), 600); }
    document.querySelectorAll('a[href="#look"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); jump(look); }));
  }
})();
