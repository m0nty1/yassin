/* Visitor numbers for the site: Google Analytics and the Meta Pixel, behind one small cookie notice.
   - Nothing here loads until the page itself has finished loading, so it never slows the first paint.
   - Until the visitor says yes: Google Analytics counts the visit with no cookies, and the Meta Pixel does not load at all.
   - The other scripts never talk to Google or Meta directly. They call YTrack.ev(name, details), or this file listens for what happens on the page.
   An empty id switches that service off. */
(function () {
  const NOT_FOUND = /^\//.test((document.currentScript && document.currentScript.getAttribute('src')) || '');  // only the 404 page links this file from the root
  const GA_ID = 'GTM-W7X98ZBW';  // the Google tag for the Analytics property yassindraw.com (a "G-…" measurement id works here too)
  const PIXEL_ID = '4693204660961389';  // Meta Pixel id, digits only

  const KEY = 'yassin-consent', AR = document.documentElement.lang === 'ar';
  const store = { get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} } };
  let consent = store.get();  // 'yes' | 'no' | null (not asked yet)
  const page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
  const lang = AR ? 'ar' : 'en';

  /* ---------- Google Analytics ---------- */
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  const grant = on => ({ analytics_storage: on ? 'granted' : 'denied', ad_storage: on ? 'granted' : 'denied', ad_user_data: on ? 'granted' : 'denied', ad_personalization: on ? 'granted' : 'denied' });
  if (GA_ID) {
    gtag('consent', 'default', grant(consent === 'yes'));
    gtag('js', new Date());
    if (!/^GTM-/.test(GA_ID)) gtag('config', GA_ID, { site_language: lang });  // a Google tag (GTM-…) carries its own settings
  }

  /* ---------- Meta Pixel (only after a yes) ---------- */
  let pixelOn = false; const waiting = [];
  function pixel() {
    if (pixelOn || !PIXEL_ID || consent !== 'yes') return;
    pixelOn = true;
    const n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!window._fbq) window._fbq = n;
    n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    fbq('init', PIXEL_ID); fbq('track', 'PageView');
    waiting.splice(0).forEach(a => fbq.apply(null, a));
    load('https://connect.facebook.net/en_US/fbevents.js');
  }

  /* ---------- loading, after the page ---------- */
  let ready = false; const later = [];
  function load(src) {
    const go = () => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); };
    ready ? go() : later.push(go);
  }
  function whenIdle() {
    ready = true; later.splice(0).forEach(f => f());
  }
  if (GA_ID) load('https://www.googletagmanager.com/' + (/^GTM-/.test(GA_ID) ? 'gtm.js' : 'gtag/js') + '?id=' + GA_ID);
  pixel();
  const idle = () => (window.requestIdleCallback ? requestIdleCallback(whenIdle, { timeout: 3000 }) : setTimeout(whenIdle, 1200));
  document.readyState === 'complete' ? idle() : addEventListener('load', idle);

  /* ---------- one call for both services ----------
     ev('add_to_cart', { item_id, value }, ['AddToCart', { content_ids, value }])  third part is the Meta name, when Meta has one */
  const clean = o => { const r = {}; for (const k in o) if (o[k] !== undefined && o[k] !== null && o[k] !== '') r[k] = o[k]; return r; };
  function ev(name, details, meta) {
    const d = clean(Object.assign({ site_language: lang }, details || {}));
    if (GA_ID) gtag('event', name, d);
    if (PIXEL_ID) {
      const std = Array.isArray(meta);
      const call = std ? ['track', meta[0], clean(meta[1] || {})] : ['trackCustom', name, d];
      if (pixelOn) fbq.apply(null, call); else if (consent !== 'no' && waiting.length < 40) waiting.push(call);
    }
    count(name, d.item_id || d.content_type || d.card || d.network || d.to || d.form || d.level || d.invited);
    if (ev.log) ev.log.push([name, d, meta || null]);
  }

  /* ---------- our own count, for the private numbers page ----------
     One small row per event in the site's own database: what happened, on which page, in which language. No name, no address, no cookie.
     The visit id is a random word that lives only until the tab closes, and it is left out after a "No thanks". */
  const DB = 'https://ghrdgnwveywfqmthozso.supabase.co', DB_KEY = 'sb_publishable_zpkP-JrkZpOqAVbIe_W-Tg_ssC1iQHe';
  const here = NOT_FOUND ? '404' : (page.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32) || 'index');
  let sent = 0;
  function visit() {
    if (consent === 'no') return null;
    try {
      let v = sessionStorage.getItem('yassin-visit');
      if (!v) { v = Math.random().toString(36).slice(2, 12).padEnd(10, '0'); sessionStorage.setItem('yassin-visit', v); }
      return /^[a-z0-9]{8,16}$/.test(v) ? v : null;
    } catch (e) { return null; }
  }
  function count(name, detail) {
    if (!DB || !/^[a-z_]{2,32}$/.test(name) || ++sent > 60) return;
    const row = { name, page: here, lang, detail: detail === undefined || detail === null || detail === '' ? null : String(detail).slice(0, 48), visit: visit() };
    try {
      fetch(DB + '/rest/v1/site_events', { method: 'POST', keepalive: true, body: JSON.stringify(row),
        headers: { apikey: DB_KEY, Authorization: 'Bearer ' + DB_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' } }).catch(() => {});
    } catch (e) {}
  }
  /* Once per visit: which country and city, phone or computer, and where the visitor came from.
     The city comes from a free lookup (geojs.io) that answers with the place only; no address is kept, and it is skipped after a "No thanks". */
  const FROM = [[/instagram/, 'instagram'], [/tiktok/, 'tiktok'], [/facebook|fb\.|messenger/, 'facebook'], [/youtube|youtu\.be/, 'youtube'], [/(^|\.)t\.co$|twitter|(^|\.)x\.com$/, 'x'],
    [/whatsapp|wa\.me/, 'whatsapp'], [/google/, 'google'], [/bing/, 'bing'], [/duckduckgo/, 'duckduckgo'], [/linktr\.ee/, 'linktree'], [/t\.me|telegram/, 'telegram'], [/linkedin|lnkd/, 'linkedin'], [/pinterest/, 'pinterest'], [/snapchat/, 'snapchat']];
  function source() {
    try {
      const tag = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40);
      if (tag) return tag;
      if (!document.referrer) return 'direct';
      const h = new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, '');
      if (h === location.hostname.replace(/^www\./, '')) return 'direct';
      const m = FROM.find(f => f[0].test(h));
      return m ? m[1] : (h.replace(/[^a-z0-9._-]/g, '').slice(0, 40) || 'direct');
    } catch (e) { return 'direct'; }
  }
  function device() {
    const u = navigator.userAgent || '', touch = navigator.maxTouchPoints > 1;
    if (/iPad|Tablet/i.test(u) || (/Android/i.test(u) && !/Mobile/i.test(u)) || (/Macintosh/i.test(u) && touch)) return 'tablet';
    return /Mobi|iPhone|iPod|Android/i.test(u) ? 'phone' : 'computer';
  }
  async function arrive() {
    try { if (sessionStorage.getItem('yassin-arrived')) return; sessionStorage.setItem('yassin-arrived', '1'); } catch (e) { return; }
    const row = { name: 'arrive', page: here, lang, detail: null, visit: visit(), device: device(), src: source() };
    if (consent !== 'no') try {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 2500);
      const g = await (await fetch('https://get.geojs.io/v1/ip/geo.json', { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })).json();
      clearTimeout(t);
      const city = String(g.city || g.region || '').trim().slice(0, 60);
      if (city) row.city = city;
    } catch (e) {}
    try {
      fetch(DB + '/rest/v1/site_events', { method: 'POST', keepalive: true, body: JSON.stringify(row),
        headers: { apikey: DB_KEY, Authorization: 'Bearer ' + DB_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' } }).catch(() => {});
    } catch (e) {}
  }
  window.YTrack = { ev, consent: () => consent, ask: () => banner(true) };

  /* ---------- the cookie notice ---------- */
  const W = AR ? {
    text: 'بنستخدم كوكيز عشان نعرف إيه اللي بيعجب الزوار ونحسّن الموقع.', yes: 'موافق', no: 'لا شكراً', label: 'الكوكيز'
  } : {
    text: 'We use cookies to see what visitors enjoy and make the site better.', yes: 'Okay', no: 'No thanks', label: 'Cookies'
  };
  let bar = null;
  function choose(v) {
    consent = v; store.set(v);
    if (GA_ID) gtag('consent', 'update', grant(v === 'yes'));
    if (v === 'yes') pixel(); else waiting.length = 0;
    if (bar) { bar.classList.remove('on'); const b = bar; bar = null; setTimeout(() => b.remove(), 400); }
  }
  function banner(force) {
    if (bar || (!force && consent) || (!GA_ID && !PIXEL_ID)) return;
    if (!document.getElementById('ckCss')) {
      const st = document.createElement('style'); st.id = 'ckCss';
      st.textContent = '.ck{position:fixed;z-index:150;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translate(-50%,24px);opacity:0;transition:opacity .4s,transform .5s cubic-bezier(.2,.8,.2,1);'
        + 'display:flex;align-items:center;gap:14px;width:max-content;max-width:calc(100vw - 24px);padding:10px 10px 10px 20px;border-radius:999px;background:#FFFDF8;color:#1C1C1C;'
        + 'box-shadow:0 0 0 1px rgba(28,28,28,.12),0 18px 40px -18px rgba(40,28,0,.45);font:400 14px/1.4 Inter,Alexandria,Arial,sans-serif}'
        + '.ck[dir=rtl]{padding:10px 20px 10px 10px;font-family:Alexandria,Inter,Arial,sans-serif}'
        + '.ck.on{opacity:1;transform:translate(-50%,0)}.ck p{margin:0}.ck div{display:flex;gap:6px;flex:none}'
        + '.ck button{font:inherit;font-weight:500;cursor:pointer;border-radius:999px;padding:8px 16px;border:1px solid rgba(28,28,28,.25);background:none;color:inherit}'
        + '.ck button.y{background:#1C1C1C;border-color:#1C1C1C;color:#FFFDF8}'
        + '@media (max-width:640px){.ck{flex-direction:column;align-items:stretch;gap:10px;width:calc(100vw - 24px);border-radius:22px;padding:14px;text-align:center}.ck[dir=rtl]{padding:14px}.ck div{justify-content:center}.ck button{flex:1}}'
        + '@media (prefers-reduced-motion:reduce){.ck{transition:none}}';
      document.head.appendChild(st);
    }
    bar = document.createElement('div'); bar.className = 'ck'; bar.dir = AR ? 'rtl' : 'ltr'; bar.lang = lang;
    bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', W.label);
    bar.innerHTML = '<p></p><div><button type="button" class="n"></button><button type="button" class="y"></button></div>';
    bar.querySelector('p').textContent = W.text;
    bar.querySelector('.n').textContent = W.no; bar.querySelector('.y').textContent = W.yes;
    bar.querySelector('.n').onclick = () => choose('no'); bar.querySelector('.y').onclick = () => choose('yes');
    document.body.appendChild(bar);
    requestAnimationFrame(() => requestAnimationFrame(() => bar && bar.classList.add('on')));
  }

  /* ---------- what we listen for on the page ---------- */
  const cartNow = () => { try { return JSON.parse(localStorage.getItem('yassin-cart')) || []; } catch (e) { return []; } };
  const total = c => c.reduce((s, x) => s + x.q * (x.price || 0), 0);
  const ids = c => c.map(x => x.id);
  const KIND = { 'yassin-piece.png': 'piece', 'yassin-my-look.png': 'look', 'yassin-my-painting.png': 'which_painting', 'yassin-museum.png': 'museum_photo' };

  function wire() {
    count('page_view');
    if (DB) arrive();
    banner();
    document.querySelectorAll('[data-cookies]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); banner(true); }));

    // a painting or a piece opened on its own view
    const pv = document.getElementById('pv');
    if (pv) {
      let was = false;
      const kind = document.getElementById('buy') ? 'piece' : 'painting';
      new MutationObserver(() => {
        const on = pv.classList.contains('open'), id = location.hash.slice(1) || undefined;
        if (on && !was) ev('view_item', { item_id: id, item_kind: kind, where: page }, ['ViewContent', { content_ids: id ? [id] : undefined, content_type: 'product', content_category: kind }]);
        was = on;
      }).observe(pv, { attributes: true, attributeFilter: ['class'] });
    }

    // clothing: cart, checkout, order
    const add = document.getElementById('addCart');
    if (add) add.addEventListener('click', () => setTimeout(() => {
      const id = location.hash.slice(1), it = cartNow().filter(x => x.id === id).pop() || {};
      ev('add_to_cart', { item_id: id, currency: 'EGP', value: it.price || undefined, size: it.size }, ['AddToCart', { content_ids: [id], content_type: 'product', currency: 'EGP', value: it.price || 0 }]);
    }, 0));
    if (document.getElementById('cartList')) {
      const c = cartNow();
      if (c.length) ev('begin_checkout', { currency: 'EGP', value: total(c), pieces: c.reduce((s, x) => s + x.q, 0) }, ['InitiateCheckout', { content_ids: ids(c), content_type: 'product', num_items: c.length, currency: 'EGP', value: total(c) }]);
    }

    // forms: an order, a question about a painting, or a message (never the words people typed)
    document.querySelectorAll('form.inq').forEach(f => {
      let before = [];
      f.addEventListener('submit', () => { before = cartNow(); }, true);
      f.addEventListener('sent', () => {
        const k = f.dataset.kind;
        if (k === 'order') ev('purchase', { transaction_id: 'Y' + Date.now().toString(36), currency: 'EGP', value: total(before), pieces: before.reduce((s, x) => s + x.q, 0) }, ['Purchase', { content_ids: ids(before), content_type: 'product', currency: 'EGP', value: total(before) }]);
        else ev('generate_lead', { form: k, item_id: pv && pv.classList.contains('open') ? location.hash.slice(1) : undefined, where: page }, [k === 'painting' ? 'Lead' : 'Contact', { content_category: k }]);
      });
    });

    // the museum door
    const door = document.getElementById('stEnter');
    if (door) door.addEventListener('click', () => ev('museum_enter', { invited: /[?&]with=/.test(location.search) ? 'yes' : 'no' }), { once: true });

    // share cards: opened, then really shared or saved
    const S = window.YShare;
    if (S && S.open) {
      const open0 = S.open;
      S.open = o => {
        const kind = KIND[o && o.file] || (o && !o.art ? 'invite' : page === 'game' ? 'game_score' : page);
        ev('share_open', { card: kind, where: page });
        if (o) { const done0 = o.onShare; o.onShare = n => { ev('share', { method: 'card', content_type: kind, where: page }); if (done0) done0(n); }; }
        return open0(o);
      };
    }

    // links out to Instagram, TikTok, WhatsApp and the rest, and the language switch
    const NETS = [['instagram.com', 'instagram'], ['tiktok.com', 'tiktok'], ['wa.me', 'whatsapp'], ['whatsapp.com', 'whatsapp'], ['facebook.com', 'facebook'], ['youtube.com', 'youtube'], ['youtu.be', 'youtube'], ['x.com', 'x'], ['twitter.com', 'x']];
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
      if (a.classList.contains('lang')) { ev('language_switch', { to: a.hreflang || '' }); return; }
      const h = a.href || '';
      if (/^mailto:/.test(h)) { ev('social_click', { network: 'email', where: page }); return; }
      if (a.closest('.shr')) return;  // the share sheet counts itself
      let host = ''; try { host = new URL(h).hostname.replace(/^www\./, ''); } catch (err) { return; }
      const n = NETS.find(x => host === x[0] || host.endsWith('.' + x[0]));
      if (n) ev('social_click', { network: n[1], where: page }, n[1] === 'whatsapp' ? ['Contact', { content_category: 'whatsapp' }] : undefined);
    }, true);
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', wire) : wire();
})();
