// Playground page: place supports and loads, then watch topopt.js grow a structure.
(function () {
  'use strict';
  const cv = document.getElementById('pg-canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  const MESHES = { s: [60, 20], m: [90, 30], l: [120, 40] };
  let nelx = 90, nely = 30;
  let tool = 'pin', loadDir = 'down';
  const supports = new Map();  // node -> 'pin' | 'roller'
  const loads = new Map();     // node -> 'down'|'up'|'left'|'right'
  let opt = null, running = false, x = null, msg = '', hover = null, dirty = false;

  const HINTS = {
    pin: '▲ fixed: tap near the bottom edge or a side wall. That point will not move. Drag along an edge to fix the whole edge.',
    roller: '△ can slide: tap near the bottom edge or a side wall. It can slide left and right, but not up or down.',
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
    const s = opt.step(); x = s.x;
    if (!isFinite(s.c)) {
      running = false; opt = null; x = null;
      msg = 'The part can still move away. Hold it in one more place, then press ▶ Run.';
      $('pg-run').textContent = '▶ Run'; stats(); draw(); setHint(msg); return;
    }
    stats(); draw();
    if (s.done) { running = false; $('pg-run').textContent = '✓ Done'; setHint(HINTS.done(Math.round(+$('pg-vol').value * 100))); return; }
    if (s.it % 5 === 0) setHint(HINTS.running(s.it));
    setTimeout(() => requestAnimationFrame(loop), 40);  // slow enough to watch the shape form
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
  let cell = 8, pad = 30;
  function resize() {
    const w = cv.parentElement.clientWidth;
    cell = Math.max(3, Math.floor((w - 2 * pad) / nelx));
    const dpr = window.devicePixelRatio || 1;
    const W = nelx * cell + 2 * pad, H = nely * cell + 2 * pad;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  const X = (i) => pad + i * cell, Y = (j) => pad + (nely - j) * cell;

  function drawSupport(px, py, t, alpha) {
    const s = 8; ctx.globalAlpha = alpha;
    ctx.fillStyle = css('--accent-2'); ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - s, py + s * 1.4); ctx.lineTo(px + s, py + s * 1.4); ctx.closePath();
    if (t === 'pin') ctx.fill();
    else { ctx.stroke(); ctx.beginPath(); ctx.arc(px - 4, py + s * 1.4 + 4, 2.6, 0, 7); ctx.arc(px + 4, py + s * 1.4 + 4, 2.6, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  function drawLoad(px, py, d, alpha) {
    const L = 24, v = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[d];
    const sx = px - v[0] * L, sy = py - v[1] * L;
    ctx.globalAlpha = alpha; ctx.strokeStyle = css('--red'); ctx.fillStyle = css('--red'); ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(px - v[0] * 6, py - v[1] * 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px, py);
    ctx.lineTo(px - v[0] * 9 - v[1] * 5.5, py - v[1] * 9 + v[0] * 5.5);
    ctx.lineTo(px - v[0] * 9 + v[1] * 5.5, py - v[1] * 9 - v[0] * 5.5); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  }

  function draw() {
    const W = nelx * cell + 2 * pad, H = nely * cell + 2 * pad;
    ctx.fillStyle = css('--panel'); ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = css('--bg-2'); ctx.fillRect(pad, pad, nelx * cell, nely * cell);
    if (x) {
      ctx.fillStyle = css('--accent');
      for (let j = 0; j < nely; j++) for (let i = 0; i < nelx; i++) {
        const a = x[j * nelx + i]; if (a < 0.02) continue;
        ctx.globalAlpha = a; ctx.fillRect(X(i), Y(j + 1), cell + 0.5, cell + 0.5);
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.strokeStyle = css('--line'); ctx.lineWidth = 1; ctx.beginPath();
      const step = Math.max(1, Math.round(10 / cell));
      for (let i = 0; i <= nelx; i += step) { ctx.moveTo(X(i), Y(0)); ctx.lineTo(X(i), Y(nely)); }
      for (let j = 0; j <= nely; j += step) { ctx.moveTo(X(0), Y(j)); ctx.lineTo(X(nelx), Y(j)); }
      ctx.stroke();
    }
    ctx.strokeStyle = css('--dim'); ctx.lineWidth = 1; ctx.strokeRect(pad, pad, nelx * cell, nely * cell);
    supports.forEach((t, n) => { const [i, j] = ij(n); drawSupport(X(i), Y(j), t, 1); });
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
  // Supports may only sit on the bottom edge or the left/right walls (never the top or inside):
  // a click is moved to the nearest of those edges.
  function snapSupport(n) {
    if (n == null) return n;
    const [i, j] = ij(n), dB = j, dL = i, dR = nelx - i;
    if (dB <= dL && dB <= dR) return nid(i, 0);
    return dL <= dR ? nid(0, j) : nid(nelx, j);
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
    [nelx, nely] = MESHES[e.target.value]; $('pg-rmin').value = (nelx / 40).toFixed(1);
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

  resize();
  // first visit: show a short demo right away
  preset('mbb', true);
})();
