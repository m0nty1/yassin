/* a card to keep and pass on: the visitor's own result, drawn as a story-size picture with the painting in it */
(function () {
  const W = 1080, H = 1920, PAD = 84;
  const INK = '#1C1C1C', GREY = '#6B645A', RULE = '#DCD4C4', SUN = '#F2B705', SUND = '#946B00', BG = '#FAF7F0';
  const SITE = 'yassindraw.com', TAG = '#YassinMuseum', AT = '@yassindraws', AT_TT = '@yassindraw';   // one hashtag on every card and in every share text, so the posts gather in one place
  const cleanName = s => (s || '').replace(/[^\p{L} ]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  // names go on a public board and on cards: a short list of insults (Arabic, English, Franco) is refused here and again in the database (public.name_ok)
  const BAD_W = ["ars", "as", "cock", "cum", "dick", "fag", "fuk", "fuku", "hoe", "kos", "nazi", "nik", "rape", "sex", "tez", "tit", "tits", "tiz", "zeb", "zob", "zobr", "احا", "انيك", "حمار", "خول", "زب", "زبي", "شاذ", "طيز", "طيزك", "عرص", "كس", "كسك", "كلب", "لبوه", "متناك", "منيك", "نيك", "وسخ"], BAD_S = ["ashole", "bastard", "biatch", "bitch", "bolock", "cunt", "ebnelmetnak", "fagot", "fck", "fuck", "hitler", "kahba", "khawal", "kosom", "kosomak", "kosomk", "ksomak", "labwa", "manyok", "metnak", "mitnak", "motherf", "mtnak", "niga", "niger", "penis", "porn", "pusy", "retard", "sharmot", "sharmout", "sharmut", "shit", "slut", "twat", "vagina", "wanker", "whore", "ابنالكلب", "خولات", "زانيه", "شرموط", "طيزك", "عرصه", "قحبه", "كسامك", "كسختك", "كسم", "متناك", "معرص", "منيوك", "نياك", "يلعن"];
  const norm = s => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^\p{L} ]/gu, '').replace(/(.)\1+/gu, '$1');
  const nameOk = n => { const s = norm(n || ''), t = s.replace(/ /g, ''); return !s.split(' ').some(w => BAD_W.includes(w)) && !BAD_S.some(b => t.includes(b)); };
  const safeName = s => { const c = cleanName(s); return nameOk(c) ? c : ''; };
  const getName = () => { try { return safeName(localStorage.getItem('yassin-name')); } catch (e) { return ''; } };
  const setName = n => { try { localStorage.setItem('yassin-name', cleanName(n)); } catch (e) {} };
  let mark = null;
  const markReady = new Promise(res => { const im = new Image(); im.onload = () => { mark = im; res(); }; im.onerror = res; im.src = (window.ROOT || '') + 'assets/mark.svg'; });
  const RTL = !!window.RTL;  // Arabic pages: the card reads from the right, in Arabic letters
  const SERIF = RTL ? 'Alexandria, Tahoma, sans-serif' : '"Playfair Display", Georgia, serif', SANS = RTL ? 'Alexandria, Tahoma, sans-serif' : 'Inter, Arial, sans-serif';
  const hfont = (i, sz) => RTL ? (i ? `700 ${sz * 1.1}px "Aref Ruqaa", Alexandria, serif` : `500 ${sz}px ${SERIF}`) : `${i ? 'italic ' : ''}500 ${sz}px ${SERIF}`;
  const fontsReady = () => document.fonts && document.fonts.load ? Promise.all((RTL ? ['500 80px Alexandria', '400 30px Alexandria', '700 80px "Aref Ruqaa"'] : []).concat(['500 80px "Playfair Display"', 'italic 500 80px "Playfair Display"', '500 30px Inter', '600 30px Inter']).map(f => document.fonts.load(f))).catch(() => {}) : Promise.resolve();

  // words in a row, some of them italic, wrapped to a width
  function rich(g, parts, x, y, maxW, size, lh) {
    const words = [];
    parts.forEach(p => String(p.t).split(/\s+/).filter(Boolean).forEach(w => words.push({ w, i: !!p.i })));
    const font = i => hfont(i, size);
    // one line when it nearly fits: shrink a little before wrapping
    const whole = sz => words.reduce((t, o) => { g.font = hfont(o.i, sz); return t + g.measureText(o.w).width + sz * .26; }, -sz * .26);
    for (let sz = size; sz >= size * .8; sz -= 2) if (whole(sz) <= maxW) { size = sz; break; }
    let cx = x, lines = 1;
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    words.forEach(o => {
      g.font = font(o.i); const ww = g.measureText(o.w).width, sp = size * .26;
      if (cx > x && cx + ww > x + maxW) { cx = x; y += lh; lines++; }
      g.fillStyle = o.i ? SUND : INK; g.fillText(o.w, RTL ? 2 * x + maxW - cx - ww : cx, y); cx += ww + sp;  // Arabic: the same flow, mirrored
    });
    return y;
  }
  function fitText(g, text, maxW, weight, size, family) {
    do { g.font = `${weight} ${size}px ${family}`; if (g.measureText(text).width <= maxW) break; size -= 2; } while (size > 18);
  }

  /* o: { kicker, head: [{t, i}], sub(name), art (canvas or image), fit: 'contain' | 'cover', facts(name): [[label, value]], foot } */
  function draw(o, name) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = BG; g.fillRect(0, 0, W, H);
    // top: the mark, the name, and where this came from
    if (mark) { const mh = 92, mw = mh * mark.naturalWidth / mark.naturalHeight || 75; g.drawImage(mark, PAD - 6, 78, mw, mh); }
    if (RTL) g.direction = 'rtl';
    g.fillStyle = INK; g.font = '600 30px Inter, Arial, sans-serif'; g.textBaseline = 'middle';
    try { g.letterSpacing = '9px'; } catch (e) {}
    g.textAlign = 'left'; g.fillText('YASSIN', PAD + 92, 126);
    g.fillStyle = SUND; g.font = RTL ? `500 28px ${SANS}` : '600 22px Inter, Arial, sans-serif'; try { g.letterSpacing = RTL ? '0px' : '5px'; } catch (e) {}
    g.textAlign = 'right'; g.fillText(RTL ? (o.kicker || '') : (o.kicker || '').toUpperCase(), W - PAD, 126);
    try { g.letterSpacing = '0px'; } catch (e) {}
    // the picture
    const ax = PAD, ay = 214, aw = W - PAD * 2, ah = 1010, a = o.art;
    const iw = a.naturalWidth || a.width, ih = a.naturalHeight || a.height;
    let dx, dy, dw, dh;
    if (o.fit === 'cover') {
      dx = ax; dy = ay; dw = aw; dh = ah;
      const s = Math.max(aw / iw, ah / ih), sw = aw / s, sh = ah / s;
      g.save(); g.shadowColor = 'rgba(40,30,10,.22)'; g.shadowBlur = 50; g.shadowOffsetY = 24; g.fillStyle = '#fff'; g.fillRect(dx, dy, dw, dh); g.restore();
      g.drawImage(a, (iw - sw) / 2, (ih - sh) / 2, sw, sh, dx, dy, dw, dh);
    } else {
      const s = Math.min(aw / iw, ah / ih); dw = iw * s; dh = ih * s; dx = ax + (aw - dw) / 2; dy = ay + (ah - dh) * .45;
      g.save(); g.shadowColor = 'rgba(40,30,10,.25)'; g.shadowBlur = 50; g.shadowOffsetY = 24; g.fillStyle = '#fff'; g.fillRect(dx, dy, dw, dh); g.restore();
      g.drawImage(a, dx, dy, dw, dh);
    }
    // the line
    let y = rich(g, o.head, PAD, Math.round(dy + dh + (1612 - dy - dh - 150) / 2 + 70), W - PAD * 2, 78, 90);
    const sub = typeof o.sub === 'function' ? o.sub(name) : o.sub;
    if (sub) { y += RTL ? 74 : 62; g.fillStyle = GREY; g.textAlign = RTL ? 'right' : 'left'; g.textBaseline = 'alphabetic'; fitText(g, sub, W - PAD * 2, 400, 34, SANS); g.fillText(sub, RTL ? W - PAD : PAD, y); }
    // the stub, like a ticket
    const ty = 1612, facts = (typeof o.facts === 'function' ? o.facts(name) : o.facts || []).filter(f => f && f[1]);
    g.strokeStyle = RULE; g.lineWidth = 3; g.setLineDash([10, 12]); g.beginPath(); g.moveTo(PAD, ty); g.lineTo(W - PAD, ty); g.stroke(); g.setLineDash([]);
    g.fillStyle = BG; [PAD - 84, W - PAD + 84].forEach(x => { g.beginPath(); g.arc(x, ty, 40, 0, 7); g.fill(); });
    const colW = (W - PAD * 2) / Math.max(1, facts.length);
    facts.forEach((f, i) => {
      const x = RTL ? W - PAD - i * colW : PAD + i * colW; g.textAlign = RTL ? 'right' : 'left'; g.textBaseline = 'alphabetic';
      g.fillStyle = GREY; g.font = RTL ? `500 24px ${SANS}` : '600 20px Inter, Arial, sans-serif'; try { g.letterSpacing = RTL ? '0px' : '4px'; } catch (e) {}
      g.fillText(RTL ? String(f[0]) : String(f[0]).toUpperCase(), x, ty + 62);
      try { g.letterSpacing = '0px'; } catch (e) {}
      g.fillStyle = INK; fitText(g, String(f[1]), colW - 28, 500, 44, SERIF); g.fillText(String(f[1]), x, ty + 122);
    });
    // foot
    g.fillStyle = SUN; g.fillRect(RTL ? W - PAD - 54 : PAD, H - 118, 54, 6);
    g.textBaseline = 'alphabetic'; g.fillStyle = INK; g.font = `500 30px ${SANS}`; g.textAlign = RTL ? 'right' : 'left'; g.fillText(o.foot || '', RTL ? W - PAD : PAD, H - 62);
    g.direction = 'ltr'; g.font = '600 30px Inter, Arial, sans-serif'; g.textAlign = RTL ? 'left' : 'right'; g.fillText(SITE, RTL ? PAD : W - PAD, H - 62);
    g.fillStyle = SUND; g.font = '600 26px Inter, Arial, sans-serif'; g.fillText(AT + '   ' + TAG, RTL ? PAD : W - PAD, H - 108);
    return c;
  }
  const toBlob = c => new Promise(res => c.toBlob(res, 'image/png'));

  // ---------- the sheet ----------
  let el = null, cur = null, blob = null, timer = 0;
  function build() {
    el = document.createElement('div'); el.className = 'shr'; el.hidden = true; el.setAttribute('data-lenis-prevent', '');
    el.innerHTML = `<div class="shr-in" role="dialog" aria-modal="true" aria-label="${T('Share')}">
      <button class="shr-x" type="button" aria-label="${T('Close')}">×</button>
      <div class="shr-pic"><img alt="${T('Your card')}"></div>
      <div class="shr-side">
        <h3></h3><p class="shr-p"></p>
        <label class="shr-name"><span>${T('Your name on it (optional)')}</span><input type="text" maxlength="16" autocomplete="given-name" placeholder="${T('Your name')}"></label>
        <div class="shr-btns"><button class="btn fill shr-go" type="button">${T('Share')}</button><button class="btn shr-save" type="button">${T('Save the picture')}</button></div>
        <div class="shr-links"><a class="shr-wa" target="_blank" rel="noopener">WhatsApp</a><a class="shr-x2" target="_blank" rel="noopener">X</a><a class="shr-fb" target="_blank" rel="noopener">Facebook</a><button class="shr-copy" type="button">${T('Copy the link')}</button></div>
        <small class="shr-note" aria-live="polite"></small>
      </div></div>`;
    document.body.appendChild(el);
    const q = s => el.querySelector(s);
    el.addEventListener('click', e => { if (e.target === el) close(); });
    q('.shr-x').onclick = close;
    addEventListener('keydown', e => { if (e.key === 'Escape' && el && !el.hidden) close(); });
    q('input').addEventListener('input', e => { const v = cleanName(e.target.value); if (v !== e.target.value.trim() && /[^\p{L} ]/u.test(e.target.value)) e.target.value = e.target.value.replace(/[^\p{L} ]/gu, ''); setName(v); clearTimeout(timer); timer = setTimeout(render, 250); });
    q('.shr-go').onclick = async () => {
      const u = url(), text = ((typeof cur.text === 'function' ? cur.text(getName()) : cur.text) || '') + ' ' + TAG + ' ' + AT;
      try {
        if (blob && navigator.canShare) {
          const f = new File([blob], cur.file || 'yassin.png', { type: 'image/png' });
          if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: text + ' ' + u }); done(); return; }
        }
        if (navigator.share) { await navigator.share({ title: 'YASSIN', text, url: u }); done(); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      copy();
    };
    q('.shr-save').onclick = () => { if (!blob) return; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = cur.file || 'yassin.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); note(T('Saved. Post it to your story or reels and mention {at} ({tt} on TikTok).', { at: AT, tt: AT_TT })); done(); };
    q('.shr-copy').onclick = copy;
  }
  const url = () => (typeof cur.url === 'function' ? cur.url(getName()) : cur.url) || location.href;
  const note = t => { el.querySelector('.shr-note').textContent = t; };
  const done = () => { if (cur && cur.onShare) cur.onShare(getName()); };
  function copy() {
    const u = url();
    const ok = () => note(T('Link copied.'));
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(ok, () => note(u)); else note(u);
    done();
  }
  async function render() {
    if (!cur) return;
    const q = s => el.querySelector(s), name = getName(), u = url(), text = ((typeof cur.text === 'function' ? cur.text(name) : cur.text) || '') + ' ' + TAG + ' ' + AT;
    q('.shr-wa').href = 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + u);
    q('.shr-x2').href = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(u);
    q('.shr-fb').href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(u);
    if (!cur.art) return;
    await Promise.all([markReady, fontsReady()]);
    const c = draw(cur, name); blob = await toBlob(c);
    const img = q('.shr-pic img'), old = img.src; img.src = URL.createObjectURL(blob); if (old.startsWith('blob:')) URL.revokeObjectURL(old);
  }
  /* open({ title, lede, art, ... card fields ..., url(name), text(name), file, onShare(name), onClose }) ; without art it is a link-only sheet */
  function open(o) {
    if (!el) build();
    cur = o; blob = null;
    const q = s => el.querySelector(s);
    q('h3').innerHTML = o.title || T('Yours to <em>keep.</em>'); q('.shr-p').textContent = o.lede || '';
    q('input').value = getName(); note(T('Mention {at} when you post it ({tt} on TikTok).', { at: AT, tt: AT_TT }));
    el.classList.toggle('link', !o.art); q('.shr-save').hidden = !o.art;
    q('.shr-go').textContent = o.go || T('Share');
    el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
    return render();
  }
  function close() { if (!el || el.hidden) return; el.classList.remove('on'); setTimeout(() => { el.hidden = true; }, 250); if (cur && cur.onClose) cur.onClose(); }

  window.YShare = { open, close, draw, cleanName, safeName, nameOk, getName, setName, ready: () => Promise.all([markReady, fontsReady()]) };
})();
