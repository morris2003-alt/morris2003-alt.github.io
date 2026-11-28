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
  let opt = null, running = false, x = null, msg = '';

  const nid = (i, j) => j * (nelx + 1) + i;
  const ij = (n) => [n % (nelx + 1), Math.floor(n / (nelx + 1))];

  function preset(name) {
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
    reset();
  }

  function reset() {
    running = false; opt = null; x = null; msg = '';
    $('pg-run').textContent = '▶ Run';
    stats(); draw();
  }

  function build() {
    const ndof = 2 * (nelx + 1) * (nely + 1);
    const F = new Float64Array(ndof), fixed = [];
    supports.forEach((t, n) => { if (t === 'pin') fixed.push(2 * n); fixed.push(2 * n + 1); });
    const vec = { down: [0, -1], up: [0, 1], left: [-1, 0], right: [1, 0] };
    loads.forEach((d, n) => { F[2 * n] += vec[d][0]; F[2 * n + 1] += vec[d][1]; });
    if (!loads.size) { msg = 'Add at least one load.'; return null; }
    if (fixed.length < 3) { msg = 'Add more supports: the part needs at least a pin and a roller.'; return null; }
    return TopOpt.create({ nelx, nely, F, fixed, volfrac: +$('pg-vol').value, rmin: +$('pg-rmin').value,
      ft: $('pg-ft').value, penal: 3, maxIter: 250 });
  }

  function loop() {
    if (!running) return;
    const s = opt.step(); x = s.x;
    if (!isFinite(s.c)) {
      running = false; msg = 'The part can move freely under these supports. Add a support and press Reset.';
      $('pg-run').textContent = '▶ Run'; stats(); draw(); return;
    }
    stats(); draw();
    if (s.done) { running = false; $('pg-run').textContent = '✓ Done'; return; }
    requestAnimationFrame(loop);
  }

  function stats() {
    const s = opt && opt.state;
    $('pg-it').textContent = s ? s.it : 0;
    $('pg-c').textContent = s && isFinite(s.c) ? s.c.toFixed(3) : '–';
    let v = 0; if (x) { for (let e = 0; e < x.length; e++) v += x[e]; v /= x.length; }
    $('pg-v').textContent = x ? (v * 100).toFixed(1) + '%' : '–';
    $('pg-msg').textContent = msg;
  }

  // ---------- drawing
  let cell = 8, pad = 18;
  function resize() {
    const w = cv.parentElement.clientWidth;
    cell = Math.max(3, Math.floor((w - 2 * pad) / nelx));
    const dpr = window.devicePixelRatio || 1;
    cv.style.width = (nelx * cell + 2 * pad) + 'px'; cv.style.height = (nely * cell + 2 * pad) + 'px';
    cv.width = (nelx * cell + 2 * pad) * dpr; cv.height = (nely * cell + 2 * pad) * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  const X = (i) => pad + i * cell, Y = (j) => pad + (nely - j) * cell;

  function draw() {
    const W = nelx * cell + 2 * pad, H = nely * cell + 2 * pad;
    ctx.fillStyle = css('--panel'); ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = css('--bg-2'); ctx.fillRect(pad, pad, nelx * cell, nely * cell);
    const acc = css('--accent');
    if (x) {
      ctx.fillStyle = acc;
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
    ctx.strokeStyle = css('--dim'); ctx.strokeRect(pad, pad, nelx * cell, nely * cell);
    // supports
    supports.forEach((t, n) => {
      const [i, j] = ij(n), px = X(i), py = Y(j), s = 7;
      ctx.fillStyle = css('--accent-2'); ctx.strokeStyle = css('--accent-2');
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - s, py + s * 1.4); ctx.lineTo(px + s, py + s * 1.4); ctx.closePath();
      if (t === 'pin') ctx.fill(); else { ctx.lineWidth = 1.6; ctx.stroke(); ctx.beginPath(); ctx.arc(px, py + s * 1.4 + 3, 2.5, 0, 7); ctx.fill(); }
    });
    // loads
    loads.forEach((d, n) => {
      const [i, j] = ij(n), px = X(i), py = Y(j), L = 22;
      const v = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[d];
      const sx = px - v[0] * L, sy = py - v[1] * L;
      ctx.strokeStyle = css('--red'); ctx.fillStyle = css('--red'); ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(px - v[0] * 6, py - v[1] * 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, py);
      ctx.lineTo(px - v[0] * 8 - v[1] * 5, py - v[1] * 8 + v[0] * 5);
      ctx.lineTo(px - v[0] * 8 + v[1] * 5, py - v[1] * 8 - v[0] * 5); ctx.closePath(); ctx.fill();
    });
  }

  // ---------- input
  function nodeAt(ev) {
    const r = cv.getBoundingClientRect();
    const i = Math.round((ev.clientX - r.left - pad) / cell), j = Math.round(nely - (ev.clientY - r.top - pad) / cell);
    if (i < 0 || i > nelx || j < 0 || j > nely) return null;
    return nid(i, j);
  }
  function apply(n) {
    if (n == null) return;
    if (tool === 'pin' || tool === 'roller') supports.set(n, tool);
    else if (tool === 'load') loads.set(n, loadDir);
    else { supports.delete(n); loads.delete(n); }
    if (opt) reset(); else draw();
  }
  let painting = false;
  cv.addEventListener('pointerdown', (e) => { painting = tool !== 'load'; apply(nodeAt(e)); });
  cv.addEventListener('pointermove', (e) => { if (painting) apply(nodeAt(e)); });
  window.addEventListener('pointerup', () => { painting = false; });

  document.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => {
    tool = b.dataset.tool;
    document.querySelectorAll('[data-tool]').forEach((c) => c.classList.toggle('on', c === b));
  }));
  $('pg-dir').addEventListener('change', (e) => { loadDir = e.target.value; });
  document.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => preset(b.dataset.preset)));
  $('pg-mesh').addEventListener('change', (e) => {
    [nelx, nely] = MESHES[e.target.value]; $('pg-rmin').value = (nelx / 40).toFixed(1);
    $('pg-rmin-v').textContent = $('pg-rmin').value; resize(); preset('mbb');
  });
  $('pg-vol').addEventListener('input', (e) => { $('pg-vol-v').textContent = Math.round(e.target.value * 100) + '%'; if (opt) reset(); });
  $('pg-rmin').addEventListener('input', (e) => { $('pg-rmin-v').textContent = (+e.target.value).toFixed(1); if (opt) reset(); });
  $('pg-ft').addEventListener('change', () => { if (opt) reset(); });
  $('pg-run').addEventListener('click', () => {
    if (running) { running = false; $('pg-run').textContent = '▶ Run'; return; }
    if (opt && opt.state.done) reset();
    if (!opt) { opt = build(); if (!opt) { stats(); return; } }
    msg = ''; running = true; $('pg-run').textContent = '❚❚ Pause'; loop();
  });
  $('pg-reset').addEventListener('click', reset);
  window.addEventListener('resize', resize);
  document.getElementById('theme-toggle')?.addEventListener('click', () => setTimeout(draw, 0));

  resize(); preset('mbb');
})();
