/* the art layer, shared by every page: words that settle, paint that reveals, marks that draw themselves, a brush for the mouse, forms */
const FORM_TO = ''; // optional: an email inbox (FormSubmit) that also gets a copy of every form
const INBOX = 'https://xaubkdzqplafbclmldvu.supabase.co', INBOX_KEY = 'sb_publishable_ToERYDHltBtVzlGG8OdPeQ_cVFHu1HG';  // the site's database: orders and messages land here
const cart = {
  get() { try { return JSON.parse(localStorage.getItem('yassin-cart')) || []; } catch (e) { return []; } },
  set(c) { localStorage.setItem('yassin-cart', JSON.stringify(c)); cartBadge(); }
};
function cartBadge() {
  const n = cart.get().reduce((s, x) => s + x.q, 0), a = document.querySelector('.cartlink');
  if (a) { a.querySelector('b').textContent = n; a.classList.toggle('has', n > 0); }
} // the inbox that receives painting, clothing and collaboration requests
(function () {
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const fine = matchMedia('(pointer:fine)').matches && !reduce;
  const isHome = !!document.querySelector('.film');
  if (document.getElementById('ring3d') || document.getElementById('cartList')) document.documentElement.classList.add('shop');
  cartBadge();

  // words settle in one by one
  document.querySelectorAll('.split').forEach(h => {
    let n = 0;
    const walk = node => [...node.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
          const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', n++); s.textContent = w; frag.appendChild(s);
        });
        c.replaceWith(frag);
      } else walk(c);
    });
    walk(h); h.style.setProperty('--n', n);
  });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.split,.paint').forEach(el => io.observe(el));
  if (reduce) document.querySelectorAll('.split,.paint').forEach(el => el.classList.add('in'));

  // marks draw themselves as they scroll into view
  const sds = [...document.querySelectorAll('.mk.draw.sd')];
  function drawMarks() {
    sds.forEach(s => {
      const r = s.getBoundingClientRect();
      const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 8;
      const p = reduce || end ? 1 : clamp((innerHeight - r.top) / (innerHeight * .4 + r.height), 0, 1);
      s.style.setProperty('--q', p.toFixed(3));
    });
  }
  addEventListener('scroll', drawMarks, { passive: true }); drawMarks();
  if (lenis) lenis.on('scroll', drawMarks);

  // numbers count up
  document.querySelectorAll('.count').forEach(el => {
    const to = +el.dataset.to; el.textContent = '0';
    new IntersectionObserver((es, o) => es.forEach(e => {
      if (!e.isIntersecting) return; o.disconnect();
      const t0 = performance.now();
      (function step(t) { const k = clamp((t - t0) / 1600, 0, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); })(t0);
    })).observe(el);
  });

  // filters
  const fl = document.getElementById('filters');
  if (fl) fl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    fl.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    const f = b.dataset.f;
    document.querySelectorAll('[data-c]').forEach(c => c.classList.toggle('off', f !== 'all' && c.dataset.c !== f));
    ScrollTrigger.refresh();
  });

  // 3D: cards lean toward the mouse
  if (fine) document.querySelectorAll('.wcard .pic3d, .tilt').forEach(el => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.setProperty('--tx', ((e.clientX - r.left) / r.width - .5).toFixed(3)); el.style.setProperty('--ty', ((e.clientY - r.top) / r.height - .5).toFixed(3)); });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--tx', 0); el.style.setProperty('--ty', 0); });
  });

  // clothing: a slow ring of pieces that turns with the scroll and the mouse
  const ring = document.getElementById('ring3d');
  if (ring) {
    let a = 0, drag = 0, mx = 0, tmx = 0, last = performance.now();
    if (fine) document.getElementById('ringStage').addEventListener('pointermove', e => { tmx = e.clientX / innerWidth - .5; });
    (function spin(t) {
      requestAnimationFrame(spin);
      const dt = Math.min(64, t - last); last = t;
      if (!reduce) a += dt * .006;
      mx += (tmx - mx) * .05;
      ring.style.transform = `rotateX(${-6 + mx * -6}deg) rotateY(${(a + scrollY * .12 + mx * 40).toFixed(2)}deg)`;
    })(last);
  }

  // the brush: soft strokes of paint follow the mouse on every page (the home page has its own)
  if (fine && !isHome && !document.getElementById('studio')) {
    const bc = document.createElement('canvas'); bc.className = 'brush-all'; document.body.appendChild(bc);
    const bx = bc.getContext('2d');
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); bc.width = innerWidth * d; bc.height = innerHeight * d; bx.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener('resize', size);
    const COLS = ['242,183,5', '47,93,158', '31,92,92', '200,55,45', '194,104,58'];
    const brush = ArtBrush(bx, { bristles: 12 });
    let px = -1, py = -1, ci = 0, travelled = 0;
    const cur = document.createElement('div'); cur.className = 'cur'; cur.innerHTML = '<span>' + T('Open') + '</span>'; document.body.appendChild(cur); document.documentElement.classList.add('art-cur');
    // a quiet second ring that never blends, so the mouse still shows on a mid-grey backdrop where the inverted ring would vanish
    const halo = document.createElement('div'); halo.className = 'cur-halo'; cur.after(halo);
    const TYPE = 'input:not([type=checkbox],[type=radio],[type=submit],[type=button],[type=range],[type=file]),textarea';
    let hue = 0, idleT = 0;
    const seen = e => { kx = e.clientX; ky = e.clientY; if (cx < -50) { cx = kx; cy = ky; } cur.classList.add('show'); cur.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => cur.classList.add('idle'), 700); };
    let cx = -100, cy = -100, kx = -100, ky = -100;
    addEventListener('pointermove', e => {
      seen(e);
      const x = e.clientX, y = e.clientY;
      // the ring's colours turn as the mouse travels
      if (px >= 0) { hue += Math.hypot(x - px, y - py) * .5; cur.style.setProperty('--h', hue.toFixed(0)); }
      if (px >= 0) { travelled += Math.hypot(x - px, y - py); if (travelled > 700) { travelled = 0; ci = (ci + 1) % COLS.length; } }
      brush.stroke(x, y, COLS[ci], .8);
      px = x; py = y;
    });
    document.addEventListener('pointerleave', () => { px = py = -1; brush.lift(); cur.classList.remove('show'); });
    addEventListener('scroll', () => { px = py = -1; brush.lift(); }, { passive: true });
    document.addEventListener('pointerover', e => {
      const a = e.target.closest('a,button,.card,select,input,textarea,label');
      seen(e);
      // over a typing field the ring becomes a writing bar; only an embedded video keeps the system pointer (the page cannot follow the mouse inside it)
      const typing = e.target.closest(TYPE), frame = e.target.closest('iframe');
      // a modal <dialog> sits in the browser's top layer, above every z-index: the ring moves inside it while it is open
      const dlg = e.target.closest('dialog'), home = dlg && dlg.matches(':modal') ? dlg : document.body;
      if (cur.parentNode !== home) { home.appendChild(cur); home.appendChild(halo); }
      cur.classList.toggle('big', !!a && !typing);
      cur.classList.toggle('type', !!typing);
      cur.classList.toggle('hide', !!frame);
      cur.querySelector('span').textContent = e.target.closest('.card') ? T('Open') : T('Go');
    });
    (function loop() {
      requestAnimationFrame(loop);
      cx += (kx - cx) * .22; cy += (ky - cy) * .22;
      halo.style.transform = cur.style.transform = `translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px)`;
      brush.tick();
      bx.save(); bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalCompositeOperation = 'destination-out'; bx.fillStyle = 'rgba(0,0,0,.03)'; bx.fillRect(0, 0, bc.width, bc.height); bx.restore();
    })();
  }

  // forms: everything goes to one inbox, with the painting or piece named in the subject
  document.querySelectorAll('form.inq').forEach(f => f.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = f.querySelector('.msg'), btn = f.querySelector('button[type=submit]');
    if (!f.checkValidity()) { f.classList.add('tried'); msg.textContent = T('Please fill in the fields marked in red.'); return; }
    if (f._honey && f._honey.value) return;
    const data = Object.fromEntries(new FormData(f));
    delete data._honey;
    const item = f.dataset.item;
    if (item) { data.item = item; data.link = location.href; }
    data._subject = f.dataset.subject + (item ? ': ' + item : '');
    data._template = 'table';
    if (f.dataset.kind === 'order') {
      const c = cart.get(); if (!c.length) { msg.textContent = T('Your cart is empty.'); return; }
      data.order = 'Y' + Date.now().toString(36).toUpperCase().slice(-6);
      data.items = c.map(x => `${x.q} × ${x.title} (size ${x.size}) ${x.price ? (x.q * x.price).toLocaleString('en-US') + ' EGP' : ''}`).join(' | ');
      data.total = c.reduce((s, x) => s + x.q * (x.price || 0), 0).toLocaleString('en-US') + ' EGP';
      if (data.country !== 'Egypt') { delete data.governorate; data.payment = 'To be agreed (outside Egypt)'; } else delete data.region;
      data._subject = 'New clothing order ' + data.order;
    }
    btn.disabled = true; msg.textContent = T('Sending…');
    try {
      // every order and message is kept in the site's database and shows in the dashboard (admin.html)
      const keep = {}; for (const k in data) if (!k.startsWith('_')) keep[k] = String(data[k]);
      const r = await fetch(INBOX + '/rest/v1/rpc/submit_form', { method: 'POST', headers: { apikey: INBOX_KEY, Authorization: 'Bearer ' + INBOX_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_kind: f.dataset.kind, p_data: keep }) });
      if (!r.ok || (await r.json()) !== true) throw 0;
      if (FORM_TO) fetch('https://formsubmit.co/ajax/' + FORM_TO, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) }).catch(() => {});
      f.reset(); f.classList.add('sent'); msg.textContent = T('Thank you. We will get back to you soon.');
      f.dispatchEvent(new CustomEvent('sent', { detail: data }));
    } catch (err) { msg.textContent = T('That did not go through. Please try again, or message me on Instagram @yassindraws.'); }
    btn.disabled = false;
  }));
})();

/* WhatsApp: every button opens the chat with a first line already written (the Arabic page writes it in Arabic) */
const waSay = (a, text) => { if (a) a.href = a.href.split('?')[0] + (text ? '?text=' + encodeURIComponent(text) : ''); };
document.querySelectorAll('a.wa[data-label]').forEach(a => waSay(a, a.dataset.label));

/* product pages: a painting or a piece opens on its own page, with its own link and its own request form */
function products(items) {
  const pv = document.getElementById('pv'), img = document.getElementById('pvImg'), thumbs = document.getElementById('pvThumbs');
  const form = pv.querySelector('form'), grid = document.getElementById('grid');  // grid is optional (the studio has none)
  let open = -1, qty = 1, size = 'M';
  const buy = document.getElementById('buy');
  if (buy) {
    buy.querySelector('#sizes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; size = b.dataset.s; buy.querySelectorAll('#sizes button').forEach(x => x.classList.toggle('on', x === b)); });
    buy.querySelector('.qty').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; qty = Math.max(1, Math.min(9, qty + +b.dataset.d)); document.getElementById('qty').textContent = qty; });
    document.getElementById('addCart').addEventListener('click', () => {
      const it = items[open], c = cart.get(), same = c.find(x => x.id === it.id && x.size === size);
      same ? same.q += qty : c.push({ id: it.id, title: it.title, src: it.src, size, q: qty, price: it.price || 0 });
      cart.set(c);
      document.getElementById('addMsg').innerHTML = `${T('Added to your cart.')} <a href="checkout.html">${T('Go to cart')}</a>`;
    });
    // share the piece you are looking at, on a card
    const sh = document.getElementById('pvShare');
    if (sh) sh.addEventListener('click', () => {
      const it = items[open], S = window.YShare; if (!it || !S) return;
      const im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = () => S.open({
        title: T('This piece, <em>painted by hand.</em>'), lede: T('Send it to a friend. The link opens this piece.'),
        kicker: T('Paintings you can wear'), art: im, fit: 'contain',
        head: [{ t: 'I found this,' }, { t: 'painted by hand.', i: 1 }],
        sub: n => n ? T('{title}. Picked by {name}.', { title: it.title, name: n }) : T('{title}.', { title: it.title }),
        facts: n => [[T('Piece'), it.title], [T('Made'), T('Painted by hand')], n ? [T('Picked by'), n] : null],
        foot: T('See the whole line.'),
        url: () => new URL('clothing.html#' + it.id, location.href).href,
        text: () => T('{title} from YASSIN. Every piece is painted by hand.', { title: it.title }),
        file: 'yassin-piece.png'
      });
      im.src = it.src;
    });
  }
  // zoom into a painting: the mouse wheel or a click brings it closer and the pointer moves around it; the sharp picture is fetched only then
  const tilt = document.getElementById('pvTilt'), zh = document.getElementById('pvZh');
  let zk = 1, zsrc = '';
  const zoomTo = (k, e) => {
    if (!zsrc) return;
    zk = Math.max(1, Math.min(5, k));
    if (zk > 1 && img.dataset.z !== zsrc) { img.dataset.z = zsrc; const hi = new Image(); const want = zsrc; hi.onload = () => { if (img.dataset.z === want && zk > 1) img.src = want; }; hi.src = want; }
    tilt.classList.toggle('zoomed', zk > 1); img.style.setProperty('--zk', zk);
    if (e) zoomAt(e);
    if (zk === 1) { tilt.style.setProperty('--tx', 0); tilt.style.setProperty('--ty', 0); }
  };
  const zoomAt = e => { const r = tilt.getBoundingClientRect(); img.style.transformOrigin = `${Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)).toFixed(2)}% ${Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100)).toFixed(2)}%`; };
  if (tilt && zh) {
    tilt.addEventListener('wheel', e => { if (!zsrc) return; e.preventDefault(); zoomTo(zk * (e.deltaY < 0 ? 1.25 : .8), e); }, { passive: false });
    tilt.addEventListener('click', e => { if (zsrc) zoomTo(zk > 1 ? 1 : 2.5, e); });
    tilt.addEventListener('pointermove', e => { if (zk > 1) zoomAt(e); });
  }
  function zoomSet(it) {
    zsrc = it.zoom || ''; zk = 1; delete img.dataset.z;
    if (tilt) { tilt.classList.remove('zoomed'); tilt.classList.toggle('can-zoom', !!zsrc); tilt.classList.toggle('cut', !!it.cut); img.style.removeProperty('--zk'); img.style.transformOrigin = ''; }
    if (zh) { zh.hidden = !zsrc; zh.textContent = T(matchMedia('(pointer:fine)').matches ? 'Scroll or click to zoom' : 'Tap to zoom'); }
  }
  function show(i, push) {
    const it = items[i]; open = i;
    img.src = it.src; img.alt = it.title; zoomSet(it);
    document.getElementById('pvTitle').textContent = it.title;
    document.getElementById('pvCat').textContent = it.cat;
    document.getElementById('pvRows').innerHTML = it.rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
    let cap = document.getElementById('pvCap');
    const capText = (document.documentElement.lang === 'ar' && it.cap_ar) || it.cap || '';
    if (!cap && capText) { cap = document.createElement('p'); cap.id = 'pvCap'; cap.className = 'pv-cap'; document.getElementById('pvRows').after(cap); }
    if (cap) { cap.textContent = capText; cap.hidden = !capText; }
    let vb = document.getElementById('pvVoice');
    if (!vb && it.voice) {
      vb = document.createElement('div'); vb.id = 'pvVoice'; vb.className = 'pv-voice';
      vb.innerHTML = `<button type="button" class="pv-vbtn" aria-pressed="false"><span class="pv-vicon" aria-hidden="true"></span><span class="pv-vtxt"><b>${T('Listen to Yassin')}</b><small>${T('In his own voice')}</small></span><span class="pv-vbar" aria-hidden="true"><i></i></span><span class="pv-vtime"></span></button><audio preload="none"></audio>`;
      (document.getElementById('pvCap') || document.getElementById('pvRows')).after(vb);
      const au = vb.querySelector('audio'), b = vb.querySelector('button'), bar = vb.querySelector('.pv-vbar i'), tm = vb.querySelector('.pv-vtime');
      const mmss = s => isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '';
      b.onclick = () => { if (au.paused) { au.play().catch(() => {}); if (window.YTrack) YTrack.ev('voice_play', { item_id: vb.dataset.id }); } else au.pause(); };
      au.onplay = () => { b.setAttribute('aria-pressed', 'true'); vb.classList.add('on'); };
      au.onpause = au.onended = () => { b.setAttribute('aria-pressed', 'false'); vb.classList.remove('on'); };
      au.onloadedmetadata = () => { tm.textContent = mmss(au.duration); };
      au.ontimeupdate = () => { bar.style.width = (au.duration ? au.currentTime / au.duration * 100 : 0) + '%'; tm.textContent = mmss(au.duration - au.currentTime); };
    }
    if (vb) {
      const au = vb.querySelector('audio'); au.pause();
      if (it.voice) { const u = it.voice; if (au.dataset.src !== u) { au.dataset.src = u; au.src = u; vb.querySelector('.pv-vbar i').style.width = '0'; vb.querySelector('.pv-vtime').textContent = ''; au.load(); } vb.dataset.id = it.id; }
      vb.hidden = !it.voice;
    }
    let tv = document.getElementById('pvVideo');
    if (!tv && it.video) {
      tv = document.createElement('div'); tv.id = 'pvVideo'; tv.className = 'pv-video';
      tv.innerHTML = `<button type="button" class="pv-tbtn"><span class="pv-ticon" aria-hidden="true"></span><span class="pv-vtxt"><b>${T('Watch Yassin with this painting')}</b><small>${T('His video from TikTok')}</small></span></button><div class="pv-tframe" hidden></div><a class="pv-tlink" target="_blank" rel="noopener">${T('Open on TikTok')}</a>`;
      (document.getElementById('pvVoice') || document.getElementById('pvCap') || document.getElementById('pvRows')).after(tv);
      tv.querySelector('button').onclick = () => {
        const f = tv.querySelector('.pv-tframe'), id = tv.dataset.v;
        f.innerHTML = `<iframe src="https://www.tiktok.com/player/v1/${id}?music_info=0&description=0&rel=0&autoplay=1" allow="autoplay; fullscreen; encrypted-media" allowfullscreen title="TikTok"></iframe>`;
        f.hidden = false; tv.classList.add('on');
        if (window.YTrack) YTrack.ev('video_play', { item_id: tv.dataset.id });
      };
    }
    if (tv) {
      const v = /^\d+$/.test(it.video || '') ? it.video : '';
      if (tv.dataset.v !== v) { const f = tv.querySelector('.pv-tframe'); f.innerHTML = ''; f.hidden = true; tv.classList.remove('on'); }
      tv.dataset.v = v; tv.dataset.id = it.id; tv.hidden = !v;
      tv.querySelector('.pv-tlink').href = 'https://www.tiktok.com/@yassindraw/video/' + v;
    }
    thumbs.innerHTML = it.back ? [it.src, it.back].map((s, k) => `<button aria-label="${k ? T('Back') : T('Front')}"><img src="${s}" alt=""></button>`).join('') : '';
    thumbs.querySelectorAll('button').forEach((b, k) => b.onclick = () => { img.src = k ? it.back : it.src; });
    if (form) { form.dataset.item = it.title; form.classList.remove('sent', 'tried'); form.querySelector('.msg').textContent = ''; }
    // the painting's own page: the link that is sent carries its picture
    const own = it.page ? new URL('p/' + it.page + '.html', location.href).href : new URL('#' + it.id, location.href).href;
    waSay(document.getElementById('pvWa'), T(buy ? 'Hello, I am asking about the piece “{title}”.' : 'Hello, I am asking about the painting “{title}”.', { title: it.title }) + ' ' + own);
    const gone = document.getElementById('pvGone'), link = document.getElementById('pvLink');
    if (gone) { const g = it.st === 'sold' || it.st === 'collection'; gone.hidden = !g; form.querySelector('button[type=submit]').textContent = g ? T('Ask for one like it') : T('I want this painting'); }
    if (link) { link.hidden = !it.page; link.textContent = T('Share this painting'); link.onclick = async () => {
      const d = { title: it.title, text: T('{title}, a painting by Yassin.', { title: it.title }), url: own };
      if (window.YTrack) YTrack.ev('painting_link', { item_id: it.id });
      try { if (navigator.share) { await navigator.share(d); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(own); link.textContent = T('Link copied.'); } catch (e) { prompt('', own); }
    }; }
    const nt = document.getElementById('pvNotify'); if (nt) nt.hidden = !it.sold;
    if (buy) {
      qty = 1; document.getElementById('qty').textContent = 1; document.getElementById('addMsg').innerHTML = '';
      const sz = it.sizes && it.sizes.length ? it.sizes : ['S', 'M', 'L', 'XL'];
      buy.querySelectorAll('#sizes button').forEach(b => { b.hidden = !sz.includes(b.dataset.s); });
      if (!sz.includes(size)) size = sz.includes('M') ? 'M' : sz[0];
      buy.querySelectorAll('#sizes button').forEach(b => b.classList.toggle('on', b.dataset.s === size));
      buy.classList.toggle('sold', !!it.sold);
      const add = document.getElementById('addCart'); add.disabled = !!it.sold; add.textContent = it.sold ? T('Sold out') : T('Add to cart');
    }
    pv.classList.add('open'); document.documentElement.classList.add('pv-open'); lenis && lenis.stop();
    if (push) try { history.pushState({ p: it.id }, '', '#' + it.id); } catch (e) {}
    pv.scrollTop = 0;
  }
  function hide(back) {
    if (open < 0) return; open = -1;
    pv.classList.remove('open'); document.documentElement.classList.remove('pv-open'); lenis && lenis.start();
    const vau = document.querySelector('#pvVoice audio'); if (vau) vau.pause(); const tvf = document.querySelector('#pvVideo .pv-tframe'); if (tvf) { tvf.innerHTML = ''; tvf.hidden = true; document.getElementById('pvVideo').classList.remove('on'); }
    if (back) try { history.pushState({}, '', location.pathname); } catch (e) {}
  }
  if (grid) grid.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) show(+c.dataset.i, true); });
  pv.querySelector('.close').onclick = () => hide(true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(true); });
  const fromHash = () => { const k = items.findIndex(x => '#' + x.id === location.hash); k >= 0 ? show(k, false) : hide(false); };
  addEventListener('popstate', fromHash); fromHash();
  return id => { const k = items.findIndex(x => x.id === id); if (k >= 0) show(k, true); };
}

/* cart and checkout */
const fmt = v => v ? T('{n} EGP', { n: v.toLocaleString('en-US') }) : T('Price on call');
function checkout() {
  const list = document.getElementById('cartList'), sum = document.getElementById('cartSum'), empty = document.getElementById('cartEmpty');
  const f = document.querySelector('#coForm form');
  function render() {
    const c = cart.get(), n = c.reduce((s, x) => s + x.q, 0);
    list.innerHTML = c.map((x, k) => `<div class="ci"><img src="${x.src}" alt=""><div><b>${T(x.title)}</b><span>${T('Size')} ${x.size}</span></div>
      <em class="pr">${fmt(x.price * x.q)}</em><div class="qty sm"><button data-k="${k}" data-d="-1" aria-label="Less">−</button><b>${x.q}</b><button data-k="${k}" data-d="1" aria-label="More">+</button></div>
      <button class="rm" data-k="${k}" aria-label="${T('Remove')}">${T('Remove')}</button></div>`).join('');
    const total = c.reduce((s, x) => s + x.q * (x.price || 0), 0), eg = !f || f.country.value === 'Egypt';
    sum.innerHTML = n ? `<div><span>${T('Pieces')}</span><b>${n}</b></div><div><span>${T('Subtotal')}</span><b>${fmt(total)}</b></div><div><span>${T('Delivery')}</span><b>${T('Confirmed by phone')}</b></div><div><span>${T('Payment')}</span><b>${eg ? T('Cash on delivery') : T('We contact you')}</b></div>` : '';
    empty.hidden = !!n; sum.hidden = !n;
    const wl = document.getElementById('coWaLine');
    if (wl) { wl.hidden = !n; waSay(document.getElementById('coWa'), T('Hello, I want to order:') + '\n' + c.map(x => `${x.q} × ${T(x.title)} (${T('size {size}', { size: x.size })})`).join('\n') + (total ? '\n' + T('Total: {total}', { total: fmt(total) }) : '')); }
  }
  list.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const c = cart.get(), k = +b.dataset.k;
    if (b.classList.contains('rm')) c.splice(k, 1); else { c[k].q = Math.max(1, Math.min(9, c[k].q + +b.dataset.d)); }
    cart.set(c); render();
  });
  const gov = document.getElementById('govWrap'), reg = document.getElementById('regWrap');
  f.country.addEventListener('change', () => {
    const eg = f.country.value === 'Egypt';
    gov.hidden = !eg; reg.hidden = eg; f.governorate.required = eg; f.region.required = !eg;
    document.getElementById('codOpt').hidden = !eg; document.getElementById('abroadNote').hidden = eg;
    f.payment.value = eg ? 'Cash on delivery' : ''; render();
  });
  f.addEventListener('sent', e => {
    document.getElementById('orderNo').textContent = e.detail.order;
    document.getElementById('orderTotal').textContent = e.detail.total;
    cart.set([]); render();
    document.getElementById('coForm').hidden = true; document.getElementById('coDone').hidden = false;
    document.querySelector('.co-cart').hidden = true; scrollTo(0, 0);
  });
  render();
}
