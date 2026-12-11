/* Language helpers. English pages leave window.I18N empty, so T() returns the English text as written.
   Arabic pages set window.I18N (English -> Arabic) and window.ROOT = '../' before this file loads. */
(function () {
  const D = window.I18N || {}, R = window.ROOT || '';
  window.T = (s, v) => {
    let r = Object.prototype.hasOwnProperty.call(D, s) ? D[s] : s;
    if (v) r = r.replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined && v[k] !== null ? v[k] : m));
    return r;
  };
  window.LANG = document.documentElement.lang || 'en';
  window.RTL = document.documentElement.dir === 'rtl';
  window.fmtDate = d => d.toLocaleDateString(window.RTL ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  if (!R) return;
  // Arabic pages live one folder down: files the scripts ask for by a relative path are found one level up.
  const fix = u => (typeof u === 'string' && /^(img|film|assets|studio)\/|^marks\.json/.test(u) ? R + u : u);
  const f0 = window.fetch; window.fetch = (u, o) => f0.call(window, fix(u), o);
  [HTMLImageElement, HTMLMediaElement, HTMLSourceElement].forEach(C => {
    const d = Object.getOwnPropertyDescriptor(C.prototype, 'src');
    if (d && d.set) Object.defineProperty(C.prototype, 'src', { get: d.get, set(v) { d.set.call(this, fix(v)); }, configurable: true });
  });
})();
