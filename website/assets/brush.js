/* one brush for every page: bristles that taper with speed, dry gaps, flicks of paint when you move fast,
   and a small swirl that blooms where the mouse comes to rest */
window.ArtBrush = function (bx, opts) {
  opts = opts || {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const N = opts.bristles || 12;
  const BR = [...Array(N)].map(() => ({ o: Math.random() * 2 - 1, w: .5 + Math.random() * 2.2, a: .35 + Math.random() * .55, dry: Math.random() }));
  let lx = -1, ly = -1, mx = -1, my = -1, wide = 10, still = null, swirls = [];
  const rgba = (c, a) => `rgba(${c},${a.toFixed(3)})`;
  function stroke(x, y, col, alpha) {
    alpha = alpha == null ? .6 : alpha;
    if (lx < 0) { lx = mx = x; ly = my = y; return; }
    const dx = x - lx, dy = y - ly, dist = Math.hypot(dx, dy);
    if (dist < 1.2) return;
    if (dist > 220) { lx = mx = x; ly = my = y; return; }
    // a real brush: slow strokes press wide, fast ones lift and thin out
    const target = clamp(26 - dist * .45, 5, 26); wide += (target - wide) * .25;
    const nmx = (lx + x) / 2, nmy = (ly + y) / 2, nx = -dy / dist, ny = dx / dist;
    bx.lineCap = 'round';
    BR.forEach((b, i) => {
      if (b.dry > .82 && Math.random() < .5) return; // dry-brush gaps
      const off = b.o * wide * .5;
      bx.strokeStyle = rgba(col, b.a * alpha * (.75 + Math.random() * .25));
      bx.lineWidth = b.w * clamp(wide / 12, .5, 2.1);
      bx.beginPath(); bx.moveTo(mx + nx * off, my + ny * off); bx.quadraticCurveTo(lx + nx * off, ly + ny * off, nmx + nx * off, nmy + ny * off); bx.stroke();
    });
    // a flick of paint on fast moves
    if (dist > 38 && Math.random() < .7) {
      const k = 2 + (Math.random() * 5 | 0);
      for (let i = 0; i < k; i++) {
        const t = 1 + Math.random() * 2.2, s = (Math.random() - .5) * 30;
        bx.fillStyle = rgba(col, alpha * (.4 + Math.random() * .5));
        bx.beginPath(); bx.arc(x + dx / dist * dist * t * .5 + nx * s, y + dy / dist * dist * t * .5 + ny * s, .8 + Math.random() * 3.2, 0, 7); bx.fill();
      }
    }
    lx = x; ly = y; mx = nmx; my = nmy;
    clearTimeout(still); still = setTimeout(() => bloom(x, y, col, alpha), 420);
  }
  // a little starry-night swirl where the brush rests
  function bloom(x, y, col, alpha) {
    if (swirls.length > 2) return;
    swirls.push({ x, y, col, alpha, t: 0, rot: Math.random() * 6.28, dir: Math.random() < .5 ? 1 : -1, r: 26 + Math.random() * 22 });
  }
  function tick() {
    swirls = swirls.filter(s => {
      s.t += 1;
      const steps = 3;
      for (let k = 0; k < steps; k++) {
        const u = (s.t * steps + k) / 120; if (u > 1) return false;
        const ang = s.rot + s.dir * u * 9.5, rad = s.r * (1 - u * .85);
        const x1 = s.x + Math.cos(ang) * rad, y1 = s.y + Math.sin(ang) * rad;
        const a2 = ang + s.dir * .35, x2 = s.x + Math.cos(a2) * rad * .96, y2 = s.y + Math.sin(a2) * rad * .96;
        bx.lineCap = 'round'; bx.strokeStyle = rgba(s.col, s.alpha * .7 * (1 - u * .5)); bx.lineWidth = 2.6 * (1 - u * .6);
        bx.beginPath(); bx.moveTo(x1, y1); bx.lineTo(x2, y2); bx.stroke();
      }
      return true;
    });
  }
  function lift() { lx = ly = mx = my = -1; clearTimeout(still); }
  return { stroke, tick, lift };
};
