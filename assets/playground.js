// Playground page: place supports and loads, then watch topopt.js grow a structure.
(function () {
  'use strict';
  const cv = document.getElementById('pg-canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  const MESHES = { s: [60, 20], m: [90, 30], l: [120, 40] };
  let nelx = 120, nely = 40;
  let tool = 'pin', loadDir = 'down';
  const supports = new Map();  // node -> 'pin' | 'roller'
  const loads = new Map();     // node -> 'down'|'up'|'left'|'right'
  let opt = null, running = false, x = null, msg = '', hover = null, dirty = false;

  const HINTS = {
    pin: '▲ fixed: tap anywhere; it drops onto the bottom edge. That point will not move. Drag sideways to fix a stretch of the edge.',
    roller: '△ can slide: tap anywhere; it drops onto the bottom edge. It can slide left and right, but not up or down.',
    load: (d) => `Push ${{ down: '↓', up: '↑', left: '←', right: '→' }[d]}: tap the point where the force pushes.`,
    erase: '✕ Erase: tap a hold or a push arrow to remove it.',
    ready: 'Ready. Press ▶ Run.',
    running: (it) => `Working… step ${it}. Faded material is being removed; the orange shape is what the part needs.`,
    done: (v) => current === null
      ? `Done! This is the stiffest layout for YOUR setup with ${v}% of the material. Odd holds or pushes give odd shapes. Pick an example above to go back.`
      : `Done! The orange shape is the stiffest layout the optimizer found with ${v}% of the material. Pick another example, or open step 3 to make your own.`,
    edit: 'To change where the part is held or pushed, use step 3 below. It is open now.',
  };
  let current = 'mbb';
  function markCard(name) {
    current = name;
    document.querySelectorAll('.pg-card').forEach((c) => c.classList.toggle('on', c.dataset.preset === name));
    $('pg-custom').hidden = !(name === null || name === 'clear');
  }

  const nid = (i, j) => j * (nelx + 1) + i;
  const ij = (n) => [n % (nelx + 1), Math.floor(n / (nelx + 1))];

  function setHint(t) { $('pg-hint').textContent = t; }
  function toolHint() { setHint(tool === 'load' ? HINTS.load(loadDir) : HINTS[tool]); }

  function preset(name, autorun) {
    supports.clear(); loads.clear();
    if (name === 'mbb') {
      supports.set(nid(0, 0), 'pin'); supports.set(nid(nelx, 0), 'roller');
      loads.set(nid(nelx / 2, nely), 'down');
    } else if (name === 'cantilever') {
      for (let j = 0; j <= nely; j++) supports.set(nid(0, j), 'pin');
      loads.set(nid(nelx, Math.round(nely / 2)), 'down');
    } else if (name === 'bridge') {
      supports.set(nid(0, 0), 'pin'); supports.set(nid(nelx, 0), 'pin');
      for (let k = 1; k <= 5; k++) loads.set(nid(Math.round(k * nelx / 6), nely), 'down');
    } else if (name === 'arch') {
      supports.set(nid(0, 0), 'pin'); supports.set(nid(nelx, 0), 'pin');
      loads.set(nid(nelx / 2, Math.round(nely / 3)), 'down');
    }
    reset(); markCard(name);
    if (name === 'clear') { selectTool('pin'); setHint('Cleared. Now tap two points near the bottom edge to hold the part (▲ fixed is selected), then add a push.'); }
    else if (autorun) start();
  }

  function reset() {
    running = false; opt = null; x = null; msg = ''; dirty = true;
    $('pg-run').textContent = '▶ Run'; $('pg-run').classList.add('pulse');
    stats(); draw();
  }

  function build() {
    const ndof = 2 * (nelx + 1) * (nely + 1);
    const F = new Float64Array(ndof), fixed = [];
    supports.forEach((t, n) => { if (t === 'pin') fixed.push(2 * n); fixed.push(2 * n + 1); });
    const vec = { down: [0, -1], up: [0, 1], left: [-1, 0], right: [1, 0] };
    loads.forEach((d, n) => { F[2 * n] += vec[d][0]; F[2 * n + 1] += vec[d][1]; });
    if (!loads.size) { msg = 'Add at least one push: choose an arrow in step 3 and tap the gray area.'; return null; }
    if (fixed.length < 3) { msg = 'Hold the part in at least two places (or fix one edge), then press ▶ Run.'; return null; }
    return TopOpt.create({ nelx, nely, F, fixed, volfrac: +$('pg-vol').value, rmin: +$('pg-rmin').value,
      ft: $('pg-ft').value, penal: 3, maxIter: 250 });
  }

  function start() {
    if (opt && opt.state.done) reset();
    if (!opt) { opt = build(); if (!opt) { stats(); setHint(msg); return; } }
    msg = ''; running = true; dirty = false;
    $('pg-run').textContent = '❚❚ Pause'; $('pg-run').classList.remove('pulse');
    setHint(HINTS.running(opt.state.it)); loop();
  }

  function loop() {
    if (!running) return;
    const t0 = performance.now();
    const s = opt.step(); x = s.x;
    if (!isFinite(s.c)) {
      running = false; opt = null; x = null;
      msg = 'The part can still move away. Hold it in one more place, then press ▶ Run.';
      $('pg-run').textContent = '▶ Run'; stats(); draw(); setHint(msg); return;
    }
    stats(); draw();
    if (s.done) { running = false; draw(); $('pg-run').textContent = '✓ Done'; setHint(HINTS.done(Math.round(+$('pg-vol').value * 100))); return; }
    if (s.it % 5 === 0) setHint(HINTS.running(s.it));
    // at least ~40 ms per step so the shape can be watched, but no extra wait when the solve is already slow
    setTimeout(() => requestAnimationFrame(loop), Math.max(0, 40 - (performance.now() - t0)));
  }

  function stats() {
    const s = opt && opt.state;
    $('pg-it').textContent = s ? s.it : 0;
    $('pg-c').textContent = s && isFinite(s.c) ? s.c.toFixed(1) : '–';
    let v = 0; if (x) { for (let e = 0; e < x.length; e++) v += x[e]; v /= x.length; }
    $('pg-v').textContent = x ? (v * 100).toFixed(1) + '%' : '–';
    $('pg-msg').textContent = msg;
  }

  // ---------- drawing
  let cell = 8, pad = 44;
  function resize() {
    const w = cv.parentElement.clientWidth;
    pad = w < 520 ? 30 : 44;
    cell = Math.max(2, Math.min(14, (w - 2 * pad) / nelx));
    const dpr = window.devicePixelRatio || 1;
    const W = nelx * cell + 2 * pad, H = nely * cell + 2 * pad;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  const X = (i) => pad + i * cell, Y = (j) => pad + (nely - j) * cell;

  // ---------- symbols (drawn like a statics textbook: triangle + hatched ground, roller on wheels)
  function hatch(x0, y0, x1, y1, nx, ny, alpha) {
    // ground line from (x0,y0) to (x1,y1) with short diagonal ticks on the side (nx,ny) points to
    ctx.globalAlpha = alpha; ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    const L = Math.hypot(x1 - x0, y1 - y0), tx = (x1 - x0) / (L || 1), ty = (y1 - y0) / (L || 1);
    ctx.lineWidth = 1; ctx.beginPath();
    for (let d = 3; d <= L; d += 5) {
      const bx = x0 + tx * d, by = y0 + ty * d;
      ctx.moveTo(bx, by); ctx.lineTo(bx + nx * 5 - tx * 4, by + ny * 5 - ty * 4);
    }
    ctx.stroke(); ctx.globalAlpha = 1;
  }
  const TS = 10, TH = 15;  // triangle half-width and height
  function drawSupport(px, py, t, alpha, ground = true) {
    const c = css('--accent-2');
    ctx.globalAlpha = alpha; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - TS, py + TH); ctx.lineTo(px + TS, py + TH); ctx.closePath();
    ctx.fillStyle = t === 'pin' ? c : css('--panel'); ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(px, py, 2.4, 0, 7); ctx.fill();  // hinge
    let gy = py + TH + 2;
    if (t === 'roller') {
      ctx.beginPath(); ctx.arc(px - 4.5, py + TH + 3.5, 3, 0, 7); ctx.arc(px + 4.5, py + TH + 3.5, 3, 0, 7); ctx.fill();
      gy = py + TH + 8;
    }
    ctx.globalAlpha = 1;
    if (ground) hatch(px - TS - 3, gy, px + TS + 3, gy, 0, 1, alpha);
  }
  function drawSupports() {
    // side walls (only the cantilever example uses them): one hatched wall per contiguous run
    for (const side of [0, nelx]) {
      const js = []; for (let j = 0; j <= nely; j++) if (supports.has(nid(side, j)) && (j > 0 || supports.has(nid(side, 1)))) js.push(j);
      if (js.length < 2) continue;
      const x0 = X(side) + (side === 0 ? -2 : 2), dir = side === 0 ? -1 : 1;
      ctx.fillStyle = css('--accent-2'); ctx.globalAlpha = 0.9;
      ctx.fillRect(Math.min(x0, x0 + dir * 3), Y(js[js.length - 1]), 3, Y(js[0]) - Y(js[js.length - 1]));
      ctx.globalAlpha = 1;
      hatch(x0 + dir * 3, Y(js[0]) + 4, x0 + dir * 3, Y(js[js.length - 1]) - 4, dir, 0, 1);
    }
    // bottom edge: contiguous runs share one ground line
    const bottom = []; for (let i = 0; i <= nelx; i++) {
      const t = supports.get(nid(i, 0));
      if (t && !((i === 0 || i === nelx) && supports.has(nid(i, 1)))) bottom.push([i, t]);
    }
    let k = 0;
    while (k < bottom.length) {
      let e = k; while (e + 1 < bottom.length && bottom[e + 1][0] === bottom[e][0] + 1) e++;
      const run = bottom.slice(k, e + 1);
      if (run.length === 1) drawSupport(X(run[0][0]), Y(0), run[0][1], 1);
      else {
        const gap = Math.max(1, Math.ceil((2 * TS + 4) / cell)); let last = -1e9, roller = false;
        run.forEach(([i, t], q) => {
          if (q === 0 || q === run.length - 1 || i - last >= gap) { if (q === run.length - 1 && i - last < gap && q > 0) return; drawSupport(X(i), Y(0), t, 1, false); last = i; }
          if (t === 'roller') roller = true;
        });
        const gy = Y(0) + TH + (roller ? 8 : 2);
        hatch(X(run[0][0]) - TS - 3, gy, X(run[run.length - 1][0]) + TS + 3, gy, 0, 1, 1);
      }
      k = e + 1;
    }
  }
  function drawLoad(px, py, d, alpha) {
    const L = Math.min(34, pad - 6), v = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[d];
    const sx = px - v[0] * L, sy = py - v[1] * L, c = css('--red');
    ctx.globalAlpha = alpha; ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(px - v[0] * 10, py - v[1] * 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px, py);
    ctx.lineTo(px - v[0] * 12 - v[1] * 7, py - v[1] * 12 + v[0] * 7);
    ctx.lineTo(px - v[0] * 12 + v[1] * 7, py - v[1] * 12 - v[0] * 7); ctx.closePath(); ctx.fill();
    ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
  }

  // ---------- material: densities up-sampled with bilinear interpolation, so edges are smooth curves
  const off = document.createElement('canvas'), octx = off.getContext('2d');
  function rgb(hex) { const h = hex.replace('#', ''); return [0, 2, 4].map((k) => parseInt(h.substr(k, 2), 16)); }
  function drawMaterial(final) {
    // one sample per screen pixel (incl. retina), bilinear density, hard edge with a 1-pixel anti-aliased band
    const dpr = window.devicePixelRatio || 1, k = final ? Math.max(1, Math.round(cell * dpr)) : 3;  // cheap while running
    const W = nelx * k, H = nely * k;
    if (off.width !== W || off.height !== H) { off.width = W; off.height = H; }
    const img = octx.createImageData(W, H), d = img.data, [r, g, b] = rgb(css('--accent'));
    const at = (i, j) => x[Math.min(nely - 1, Math.max(0, j)) * nelx + Math.min(nelx - 1, Math.max(0, i))];
    const band = 1.5 / k;  // soft enough to hide the element grid, still a clean edge
    for (let v = 0; v < H; v++) {
      const ey = nely - 1 - ((v + 0.5) / k - 0.5), j0 = Math.floor(ey), fy = ey - j0;
      for (let u = 0; u < W; u++) {
        const ex = (u + 0.5) / k - 0.5, i0 = Math.floor(ex), fx = ex - i0;
        let a = (at(i0, j0) * (1 - fx) + at(i0 + 1, j0) * fx) * (1 - fy) + (at(i0, j0 + 1) * (1 - fx) + at(i0 + 1, j0 + 1) * fx) * fy;
        if (final) a = Math.min(1, Math.max(0, (a - 0.5) / (2 * band) + 0.5));  // crisp outline once done
        const o = 4 * (v * W + u); d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255 * a;
      }
    }
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = !final;
    ctx.drawImage(off, pad, pad, nelx * cell, nely * cell);
    ctx.imageSmoothingEnabled = true;
  }

  function draw() {
    const W = nelx * cell + 2 * pad, H = nely * cell + 2 * pad;
    ctx.fillStyle = css('--panel'); ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = css('--bg-2'); ctx.fillRect(pad, pad, nelx * cell, nely * cell);
    if (x) drawMaterial(!running && opt && opt.state.done);
    else {
      ctx.strokeStyle = css('--line'); ctx.lineWidth = 1; ctx.beginPath();
      const step = Math.max(1, Math.round(10 / cell));
      for (let i = 0; i <= nelx; i += step) { ctx.moveTo(X(i), Y(0)); ctx.lineTo(X(i), Y(nely)); }
      for (let j = 0; j <= nely; j += step) { ctx.moveTo(X(0), Y(j)); ctx.lineTo(X(nelx), Y(j)); }
      ctx.stroke();
    }
    ctx.setLineDash([4, 4]); ctx.strokeStyle = css('--dim'); ctx.lineWidth = 1;
    ctx.strokeRect(pad + 0.5, pad + 0.5, nelx * cell - 1, nely * cell - 1); ctx.setLineDash([]);
    drawSupports();
    loads.forEach((d, n) => { const [i, j] = ij(n); drawLoad(X(i), Y(j), d, 1); });
    if (hover != null && !running && $('pg-own').open) {  // preview of what a click will do
      const hn = (tool === 'pin' || tool === 'roller') ? snapSupport(hover) : hover;
      const [i, j] = ij(hn), px = X(i), py = Y(j);
      ctx.strokeStyle = css('--text'); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(px, py, 5, 0, 7); ctx.stroke();
      if (tool === 'pin' || tool === 'roller') drawSupport(px, py, tool, 0.45);
      else if (tool === 'load') drawLoad(px, py, loadDir, 0.45);
    }
  }

  // ---------- input
  function nodeAt(ev) {
    const r = cv.getBoundingClientRect();
    const i = Math.round((ev.clientX - r.left - pad) / cell), j = Math.round(nely - (ev.clientY - r.top - pad) / cell);
    if (i < 0 || i > nelx || j < 0 || j > nely) return null;
    return nid(i, j);
  }
  // Supports may only sit on the bottom edge: a click anywhere drops straight down onto it.
  function snapSupport(n) {
    if (n == null) return n;
    return nid(ij(n)[0], 0);
  }
  function apply(n) {
    if (n == null) return;
    if (!$('pg-own').open) { $('pg-own').open = true; setHint(HINTS.edit); return; }
    if (running) { running = false; }
    if (tool === 'pin' || tool === 'roller') supports.set(snapSupport(n), tool);
    else if (tool === 'load') loads.set(n, loadDir);
    else { supports.delete(n); loads.delete(n); }
    reset(); markCard(null); setHint(tool === 'erase' ? 'Removed. Press ▶ Run when ready.' : 'Added. Add more, or press ▶ Run.');
  }
  let painting = false;
  cv.addEventListener('pointerdown', (e) => { const open = $('pg-own').open; painting = open && (tool === 'pin' || tool === 'roller' || tool === 'erase'); apply(nodeAt(e)); });
  cv.addEventListener('pointermove', (e) => {
    const n = nodeAt(e);
    if (painting) apply(n);
    if (n !== hover) { hover = n; if (!running) draw(); }
  });
  cv.addEventListener('pointerleave', () => { hover = null; if (!running) draw(); });
  window.addEventListener('pointerup', () => { painting = false; });

  function selectTool(t) {
    tool = t;
    document.querySelectorAll('[data-tool]').forEach((c) => c.classList.toggle('on', c.dataset.tool === t));
    document.querySelectorAll('[data-load]').forEach((c) => c.classList.toggle('on', t === 'load' && c.dataset.load === loadDir));
    toolHint();
  }
  document.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => selectTool(b.dataset.tool)));
  document.querySelectorAll('[data-load]').forEach((b) => b.addEventListener('click', () => { loadDir = b.dataset.load; selectTool('load'); }));
  document.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => preset(b.dataset.preset, true)));
  $('pg-mesh').addEventListener('change', (e) => {
    [nelx, nely] = MESHES[e.target.value]; $('pg-rmin').value = { s: 1.5, m: 1.5, l: 1.8 }[e.target.value];
    $('pg-rmin-v').textContent = $('pg-rmin').value; resize(); preset('mbb', true);
  });
  $('pg-vol').addEventListener('input', (e) => { $('pg-vol-v').textContent = Math.round(e.target.value * 100) + '%'; if (opt) { reset(); setHint(HINTS.ready); } });
  $('pg-rmin').addEventListener('input', (e) => { $('pg-rmin-v').textContent = (+e.target.value).toFixed(1); if (opt) { reset(); setHint(HINTS.ready); } });
  $('pg-ft').addEventListener('change', () => { if (opt) { reset(); setHint(HINTS.ready); } });
  $('pg-run').addEventListener('click', () => {
    if (running) { running = false; $('pg-run').textContent = '▶ Run'; setHint('Paused. Press ▶ Run to continue.'); return; }
    if (opt && opt.state.done) { reset(); }
    start();
  });
  $('pg-reset').addEventListener('click', () => { reset(); setHint('Back to the full block. Press ▶ Run to start again.'); });
  window.addEventListener('resize', resize);
  document.getElementById('theme-toggle')?.addEventListener('click', () => setTimeout(draw, 0));

  if (window.innerWidth < 700) {  // phones: smaller mesh so it finishes quickly
    $('pg-mesh').value = 'm'; [nelx, nely] = MESHES.m; $('pg-rmin').value = 1.5; $('pg-rmin-v').textContent = '1.5';
  }
  resize();
  // first visit: show a short demo right away
  preset('mbb', true);
})();
