// Playground page: place supports and loads, then watch topopt.js grow a structure.
(function () {
  'use strict';
  const cv = document.getElementById('pg-canvas');
  if (!cv) return;
  let ctx = cv.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  const MESHES = { s: [60, 20], m: [90, 30], l: [120, 40] };
  let nelx = 120, nely = 40;
  let tool = 'pin', loadDir = 'down';
  const supports = new Map();  // node -> 'pin' | 'roller'
  const loads = new Map();     // node -> 'down'|'up'|'left'|'right'
  const mag = new Map();       // node -> force in kN
  const DEF_F = 10;           // default force per push, kN
  let span = 12;               // span of the design area in metres (height = span / 3)
  const hm = () => span / nelx;  // metres per element
  const setLoad = (n, d, f) => { loads.set(n, d); mag.set(n, f ?? mag.get(n) ?? DEF_F); };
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
      : `Done! This is the stiffest layout the optimizer found with ${v}% of the material, coloured by stress: red members carry the most load. Pick another example, or open step 3 to make your own.`,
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
    supports.clear(); loads.clear(); mag.clear();
    if (name === 'mbb') {
      supports.set(nid(0, 0), 'pin'); supports.set(nid(nelx, 0), 'roller');
      setLoad(nid(nelx / 2, nely), 'down');
    } else if (name === 'cantilever') {
      for (let j = 0; j <= nely; j++) supports.set(nid(0, j), 'pin');
      setLoad(nid(nelx, Math.round(nely / 2)), 'down');
    } else if (name === 'bridge') {
      supports.set(nid(0, 0), 'pin'); supports.set(nid(nelx, 0), 'pin');
      for (let k = 1; k <= 5; k++) setLoad(nid(Math.round(k * nelx / 6), nely), 'down');
    } else if (name === 'arch') {
      supports.set(nid(0, 0), 'pin'); supports.set(nid(nelx, 0), 'pin');
      setLoad(nid(nelx / 2, Math.round(nely / 3)), 'down');
    }
    reset(); markCard(name);
    if (name === 'clear') { selectTool('pin'); setHint('Cleared. Now tap two points near the bottom edge to hold the part (▲ fixed is selected), then add a push.'); }
    else if (autorun) start();
  }

  function reset() {
    running = false; opt = null; x = null; msg = ''; dirty = true; field = null; frame = null; fa = null; $('pg-cbar').hidden = true; $('pg-fa').hidden = true;
    $('pg-run').textContent = '▶ Run'; $('pg-run').classList.add('pulse');
    stats(); draw(); renderTable();
  }

  function build() {
    const ndof = 2 * (nelx + 1) * (nely + 1);
    const F = new Float64Array(ndof), fixed = [];
    supports.forEach((t, n) => { if (t === 'pin') fixed.push(2 * n); fixed.push(2 * n + 1); });
    const vec = { down: [0, -1], up: [0, 1], left: [-1, 0], right: [1, 0] };
    loads.forEach((d, n) => { const f = mag.get(n) ?? DEF_F; F[2 * n] += f * vec[d][0]; F[2 * n + 1] += f * vec[d][1]; });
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
    if (s.done) { running = false; field = stressField(); frame = lineModel(); showColorbar(); draw(); fa = frameAnalysis(frame); showFA(); $('pg-run').textContent = '✓ Done'; setHint(HINTS.done(Math.round(+$('pg-vol').value * 100))); return; }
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
  function drawLoads() {  // arrows plus their size, like load labels in an FEA model
    loads.forEach((d, n) => {
      const [i, j] = ij(n), px = X(i), py = Y(j); drawLoad(px, py, d, 1);
      const L = Math.min(34, pad - 6), v = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[d];
      ctx.font = '600 11px JetBrains Mono, monospace'; ctx.fillStyle = css('--red');
      ctx.textAlign = v[0] ? 'center' : 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(fmt(mag.get(n) ?? DEF_F) + ' kN', px - v[0] * (L + 4) + (v[0] ? 0 : 6), py - v[1] * (L * 0.6) - (v[0] ? 10 : 0));
      ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
    });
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
  // ---------- stress result (shown once the optimizer is done), styled like an FEA contour plot
  let view = 'lines', field = null, frame = null;
  const NB = 10;  // number of colour bands
  const BANDS = Array.from({ length: NB }, (_, q) => hsl(240 * (1 - q / (NB - 1)), 1, 0.5));
  function hsl(h, s, l) {
    const f = (n) => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
    return [f(0), f(8), f(4)].map(Math.round);
  }
  function stressField() {
    // von Mises stress at each element centre, in the solid material (E0 = 1, nu = 0.3)
    const U = opt.U, nu = 0.3, c = 1 / (1 - nu * nu), nel = nelx * nely, vm = new Float64Array(nel);
    const dNx = [-0.5, 0.5, 0.5, -0.5], dNy = [-0.5, -0.5, 0.5, 0.5];
    for (let j = 0; j < nely; j++) for (let i = 0; i < nelx; i++) {
      const n0 = j * (nelx + 1) + i, ns = [n0, n0 + 1, n0 + nelx + 2, n0 + nelx + 1];
      let ex = 0, ey = 0, g = 0;
      for (let a = 0; a < 4; a++) {
        const ux = U[2 * ns[a]], uy = U[2 * ns[a] + 1];
        ex += dNx[a] * ux; ey += dNy[a] * uy; g += dNy[a] * ux + dNx[a] * uy;
      }
      const sx = c * (ex + nu * ey), sy = c * (nu * ex + ey), txy = c * (1 - nu) / 2 * g;
      vm[j * nelx + i] = Math.sqrt(sx * sx - sx * sy + sy * sy + 3 * txy * txy);
    }
    // average onto nodes (solid elements only) so the bands follow the members smoothly
    const nv = new Float64Array((nelx + 1) * (nely + 1)), nw = new Float64Array(nv.length), solid = [];
    for (let j = 0; j < nely; j++) for (let i = 0; i < nelx; i++) {
      const e = j * nelx + i; if (x[e] < 0.5) continue; solid.push(vm[e]);
      for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const n = (j + dj) * (nelx + 1) + i + di; nv[n] += vm[e]; nw[n] += 1; }
    }
    for (let n = 0; n < nv.length; n++) nv[n] = nw[n] ? nv[n] / nw[n] : 0;
    solid.sort((a, b) => a - b);
    const top = solid.length ? solid[Math.floor(0.98 * (solid.length - 1))] : 1;  // ignore the few peak values at point loads
    return { nv, top };
  }
  // ---------- line model: thin the solid shape to its centre lines, like the frame model in an FEA program
  function lineModel() {
    const R = 2, MW = nelx * R, MH = nely * R;  // mask at half-element resolution, row 0 = bottom
    const at = (i, j) => x[Math.min(nely - 1, Math.max(0, j)) * nelx + Math.min(nelx - 1, Math.max(0, i))];
    let m = new Uint8Array(MW * MH);
    for (let w = 0; w < MH; w++) for (let u = 0; u < MW; u++) {
      const ex = (u + 0.5) / R - 0.5, ey = (w + 0.5) / R - 0.5, i0 = Math.floor(ex), j0 = Math.floor(ey), fx = ex - i0, fy = ey - j0;
      const d = (at(i0, j0) * (1 - fx) + at(i0 + 1, j0) * fx) * (1 - fy) + (at(i0, j0 + 1) * (1 - fx) + at(i0 + 1, j0 + 1) * fx) * fy;
      m[w * MW + u] = d > 0.5 ? 1 : 0;
    }
    const get = (u, w) => (u < 0 || w < 0 || u >= MW || w >= MH) ? 0 : m[w * MW + u];
    // Zhang-Suen thinning
    const nb = (u, w) => [get(u, w + 1), get(u + 1, w + 1), get(u + 1, w), get(u + 1, w - 1), get(u, w - 1), get(u - 1, w - 1), get(u - 1, w), get(u - 1, w + 1)];
    for (let changed = true; changed;) {
      changed = false;
      for (const pass of [0, 1]) {
        const del = [];
        for (let w = 0; w < MH; w++) for (let u = 0; u < MW; u++) {
          if (!m[w * MW + u]) continue;
          const P = nb(u, w), B = P.reduce((a, b) => a + b, 0);
          if (B < 2 || B > 6) continue;
          let A = 0; for (let q = 0; q < 8; q++) if (!P[q] && P[(q + 1) % 8]) A++;
          if (A !== 1) continue;
          if (pass === 0 ? (P[0] * P[2] * P[4] || P[2] * P[4] * P[6]) : (P[0] * P[2] * P[6] || P[0] * P[4] * P[6])) continue;
          del.push(w * MW + u);
        }
        if (del.length) { changed = true; del.forEach((k) => { m[k] = 0; }); }
      }
    }
    // graph on the skeleton pixels: 8-neighbour links, but drop a diagonal link when the two pixels
    // already touch through a shared side neighbour (otherwise every stair step looks like a junction)
    const adj = new Map();
    for (let k = 0; k < m.length; k++) if (m[k]) {
      const u = k % MW, w = (k / MW) | 0, list = [];
      for (const [du, dw] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (get(u + du, w + dw)) list.push((w + dw) * MW + u + du);
      for (const [du, dw] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        if (!get(u + du, w + dw)) continue;
        if (get(u + du, w) || get(u, w + dw)) continue;
        list.push((w + dw) * MW + u + du);
      }
      adj.set(k, list);
    }
    const dg = (k) => adj.get(k).length;
    const isNode = (k) => dg(k) !== 2;
    const used = new Set(), paths = [], ek = (a, b) => a < b ? a + ',' + b : b + ',' + a;
    const walk = (start, next) => {
      const path = [start]; let prev = start, cur = next; used.add(ek(start, next));
      while (!isNode(cur) && cur !== start) {
        path.push(cur);
        const nx = adj.get(cur).find((k) => k !== prev && !used.has(ek(cur, k)));
        if (nx === undefined) break;
        used.add(ek(cur, nx)); prev = cur; cur = nx;
      }
      path.push(cur); return path;
    };
    adj.forEach((list, k) => { if (isNode(k)) list.forEach((n) => { if (!used.has(ek(k, n))) paths.push(walk(k, n)); }); });
    adj.forEach((list, k) => { if (list.length === 2 && !used.has(ek(k, list[0]))) paths.push(walk(k, list[0])); });  // closed rings
    const deg = dg; const cn = (k) => (dg(k) === 1 ? 1 : 2);
    const P = (k) => [(k % MW + 0.5) / R, ((k / MW | 0) + 0.5) / R];  // element coordinates, y up
    // drop short dangling spurs (fuzz from thinning) unless they reach a load or support
    const anchors = []; supports.forEach((t, n) => anchors.push(ij(n))); loads.forEach((d, n) => anchors.push(ij(n)));
    const nearAnchor = (p) => anchors.some(([i, j]) => Math.hypot(p[0] - i, p[1] - j) < 3);
    const endDeg = (k) => dg(k) === 1;
    const keep = paths.filter((pth) => {
      const L = pth.length / R, a = pth[0], b = pth[pth.length - 1];
      const dangling = endDeg(a) || endDeg(b);
      return !(dangling && L < 4 && !nearAnchor(P(endDeg(a) ? a : b)));
    });
    // straighten each chain (Douglas-Peucker) into a few line elements
    const dp = (pts, tol) => {
      if (pts.length < 3) return pts;
      const [a, b] = [pts[0], pts[pts.length - 1]]; let best = -1, bi = 0;
      for (let q = 1; q < pts.length - 1; q++) {
        const d = Math.abs((b[0] - a[0]) * (a[1] - pts[q][1]) - (a[0] - pts[q][0]) * (b[1] - a[1])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
        if (d > best) { best = d; bi = q; }
      }
      return best > tol ? dp(pts.slice(0, bi + 1), tol).slice(0, -1).concat(dp(pts.slice(bi), tol)) : [a, b];
    };
    const sAt = (p) => {  // nodal stress interpolated at a point
      const i = Math.min(nelx - 1, Math.max(0, Math.floor(p[0]))), j = Math.min(nely - 1, Math.max(0, Math.floor(p[1]))), gx = p[0] - i, gy = p[1] - j;
      const v = (a, b) => field.nv[b * (nelx + 1) + a];
      return (v(i, j) * (1 - gx) + v(i + 1, j) * gx) * (1 - gy) + (v(i, j + 1) * (1 - gx) + v(i + 1, j + 1) * gx) * gy;
    };
    const segs = [], ends = [];
    keep.forEach((pth) => {
      const pts = dp(pth.map(P), 0.9);
      for (let q = 0; q + 1 < pts.length; q++) segs.push({ a: pts[q], b: pts[q + 1] });
      if (endDeg(pth[0])) ends.push(pts[0]);
      if (endDeg(pth[pth.length - 1])) ends.push(pts[pts.length - 1]);
    });
    // merge end points that are within a pixel of each other (thinning leaves small gaps at junctions)
    const pts = []; segs.forEach((g) => { pts.push(g.a, g.b); });
    for (let q = 0; q < pts.length; q++) for (let r = q + 1; r < pts.length; r++) {
      if (pts[q] !== pts[r] && Math.hypot(pts[q][0] - pts[r][0], pts[q][1] - pts[r][1]) < 1.2) { pts[r][0] = pts[q][0]; pts[r][1] = pts[q][1]; }
    }
    // tie every load, and every support that touches material, to the nearest point on the frame
    // (a support under a thick block is not reached by its centre line, so it must be joined explicitly)
    const touches = ([i, j]) => [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]].some(([a, b]) => a >= 0 && b >= 0 && a < nelx && b < nely && x[b * nelx + a] > 0.5);
    const base = segs.slice();
    const tie = (L, maxD) => {
      let best = null, bd = maxD;
      base.forEach((g) => {
        const vx = g.b[0] - g.a[0], vy = g.b[1] - g.a[1], len2 = vx * vx + vy * vy || 1;
        const t = Math.max(0, Math.min(1, ((L[0] - g.a[0]) * vx + (L[1] - g.a[1]) * vy) / len2));
        const f = [g.a[0] + t * vx, g.a[1] + t * vy], dd = Math.hypot(L[0] - f[0], L[1] - f[1]);
        if (dd < bd) { bd = dd; best = f; }
      });
      if (best && bd > 0.3) segs.push({ a: best, b: L });
    };
    // supports: a fixed edge (cantilever wall) is many nodes; tie only those next to a member end or a member
    const supPts = []; supports.forEach((t, n) => { const p = ij(n); if (touches(p)) supPts.push(p); });
    const wall = supPts.filter((p) => p[1] > 0);
    if (wall.length > 2) ends.forEach((e) => { let best = null, bd = 6; wall.forEach((p) => { const d = Math.hypot(e[0] - p[0], e[1] - p[1]); if (d < bd) { bd = d; best = p; } }); if (best) segs.push({ a: e, b: best }); });
    supPts.filter((p) => p[1] === 0).forEach((p) => tie(p, Math.max(nely, 12)));
    loads.forEach((d, n) => tie(ij(n), Infinity));  // every load must reach the frame
    segs.forEach((g) => { const n = 6; let sum = 0;
      for (let t = 0; t <= n; t++) sum += sAt([g.a[0] + (g.b[0] - g.a[0]) * t / n, g.a[1] + (g.b[1] - g.a[1]) * t / n]);
      g.s = sum / (n + 1); });
    // nodes worth a dot: where three or more members meet, or a member ends
    const count = new Map(), key = (p) => p[0].toFixed(2) + ',' + p[1].toFixed(2);
    segs.forEach((g) => { [g.a, g.b].forEach((p) => count.set(key(p), (count.get(key(p)) || 0) + 1)); });
    const nodes = []; const seen = new Set();
    segs.forEach((g) => { [g.a, g.b].forEach((p) => { const k = key(p); if (!seen.has(k) && count.get(k) !== 2) { seen.add(k); nodes.push(p); } }); });
    return { segs, nodes };
  }

  // ---------- frame analysis of the line model: 2D beam elements (u, v, rotation at each node)
  let fa = null, faQty = 'M';
  const fcv = document.getElementById('fa-canvas'), fctx = fcv.getContext('2d');
  function dens(px, py) {  // material density at a point (element units)
    const ex = px - 0.5, ey = py - 0.5, i0 = Math.floor(ex), j0 = Math.floor(ey), fx = ex - i0, fy = ey - j0;
    const at = (i, j) => (i < 0 || j < 0 || i >= nelx || j >= nely) ? 0 : x[j * nelx + i];
    return (at(i0, j0) * (1 - fx) + at(i0 + 1, j0) * fx) * (1 - fy) + (at(i0, j0 + 1) * (1 - fx) + at(i0 + 1, j0 + 1) * fx) * fy;
  }
  function frameAnalysis(fr) {
    // 1. nodes: merge coincident end points, split members where a tie lands mid-member
    const nodes = [], key = (p) => Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4), idx = new Map();
    const nodeOf = (p) => {
      for (let q = 0; q < nodes.length; q++) if (Math.hypot(nodes[q][0] - p[0], nodes[q][1] - p[1]) < 0.35) return q;
      nodes.push([p[0], p[1]]); return nodes.length - 1;
    };
    let els = [];
    fr.segs.forEach((g) => { const a = nodeOf(g.a), b = nodeOf(g.b); if (a !== b) els.push([a, b]); });
    for (let changed = true, guard = 0; changed && guard < 50; guard++) {
      changed = false;
      for (let n = 0; n < nodes.length && !changed; n++) for (let e = 0; e < els.length; e++) {
        const [a, b] = els[e]; if (a === n || b === n) continue;
        const A = nodes[a], B = nodes[b], P = nodes[n], vx = B[0] - A[0], vy = B[1] - A[1], L2 = vx * vx + vy * vy;
        const t = ((P[0] - A[0]) * vx + (P[1] - A[1]) * vy) / L2;
        if (t <= 0.02 || t >= 0.98) continue;
        if (Math.hypot(A[0] + t * vx - P[0], A[1] + t * vy - P[1]) > 0.3) continue;
        els.splice(e, 1, [a, n], [n, b]); changed = true; break;
      }
    }
    const seen = new Set(); els = els.filter(([a, b]) => { const k = Math.min(a, b) + '-' + Math.max(a, b); if (seen.has(k)) return false; seen.add(k); return true; });
    // 2. section depth of each member, measured across the optimized shape at its middle
    const depth = els.map(([a, b]) => {
      const A = nodes[a], B = nodes[b], L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L;
      const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; let w = 0;
      for (const sg of [1, -1]) for (let d = 0.25; d < 15; d += 0.25) { if (dens(m[0] + sg * nx * d, m[1] + sg * ny * d) < 0.5) { w += d; break; } }
      return Math.min(15, Math.max(1, w));
    });
    // 3. stiffness matrix (E = 1, unit out-of-plane thickness: A = h, I = h^3 / 12)
    const nd = nodes.length * 3, K = Array.from({ length: nd }, () => new Float64Array(nd)), F = new Float64Array(nd);
    const local = els.map(([a, b], e) => {
      const A = nodes[a], B = nodes[b], L = Math.hypot(B[0] - A[0], B[1] - A[1]), c = (B[0] - A[0]) / L, s = (B[1] - A[1]) / L;
      const h = depth[e], EA = h, EI = h * h * h / 12;
      const k = [
        [EA / L, 0, 0, -EA / L, 0, 0],
        [0, 12 * EI / L ** 3, 6 * EI / L ** 2, 0, -12 * EI / L ** 3, 6 * EI / L ** 2],
        [0, 6 * EI / L ** 2, 4 * EI / L, 0, -6 * EI / L ** 2, 2 * EI / L],
        [-EA / L, 0, 0, EA / L, 0, 0],
        [0, -12 * EI / L ** 3, -6 * EI / L ** 2, 0, 12 * EI / L ** 3, -6 * EI / L ** 2],
        [0, 6 * EI / L ** 2, 2 * EI / L, 0, -6 * EI / L ** 2, 4 * EI / L]];
      const T = [[c, s, 0, 0, 0, 0], [-s, c, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0], [0, 0, 0, c, s, 0], [0, 0, 0, -s, c, 0], [0, 0, 0, 0, 0, 1]];
      const dof = [3 * a, 3 * a + 1, 3 * a + 2, 3 * b, 3 * b + 1, 3 * b + 2];
      for (let p = 0; p < 6; p++) for (let q = 0; q < 6; q++) {
        let v = 0; for (let r = 0; r < 6; r++) for (let t = 0; t < 6; t++) v += T[r][p] * k[r][t] * T[t][q];
        K[dof[p]][dof[q]] += v;
      }
      return { k, T, dof, L, c, s };
    });
    // 4. supports and loads sit on nodes at their exact grid positions
    const fixed = new Set(), bcNode = [];
    supports.forEach((t, n) => { const [i, j] = ij(n); nodes.forEach((p, q) => { if (Math.hypot(p[0] - i, p[1] - j) < 0.35) { fixed.add(3 * q + 1); if (t === 'pin') fixed.add(3 * q); bcNode.push(q); } }); });
    const vec = { down: [0, -1], up: [0, 1], left: [-1, 0], right: [1, 0] }; let Fx = 0, Fy = 0;
    loads.forEach((d, n) => { const [i, j] = ij(n); const q = nodes.findIndex((p) => Math.hypot(p[0] - i, p[1] - j) < 0.35);
      const f = mag.get(n) ?? DEF_F;
      if (q >= 0) { F[3 * q] += f * vec[d][0]; F[3 * q + 1] += f * vec[d][1]; Fx += f * vec[d][0]; Fy += f * vec[d][1]; } });
    // 5. solve (Gaussian elimination); a near-zero pivot means part of the frame can move freely
    const free = []; for (let q = 0; q < nd; q++) if (!fixed.has(q)) free.push(q);
    const n = free.length, M = free.map((r) => Float64Array.from(free.map((c) => K[r][c]))), rhs = Float64Array.from(free.map((r) => F[r]));
    const diag = Array.from({ length: n }, (_, q) => M[q][q]).sort((a, b) => a - b), kmax = diag[Math.floor(n / 2)] || 1;  // typical stiffness
    let unstable = false;
    for (let q = 0; q < n; q++) M[q][q] += 1e-10 * kmax;  // tiny springs keep a mechanism solvable so it can be reported
    for (let col = 0; col < n; col++) {
      let piv = col; for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      [M[col], M[piv]] = [M[piv], M[col]]; [rhs[col], rhs[piv]] = [rhs[piv], rhs[col]];
      if (Math.abs(M[col][col]) < 1e-8 * kmax) unstable = true;
      for (let r = col + 1; r < n; r++) { const f = M[r][col] / M[col][col]; if (!f) continue; for (let c = col; c < n; c++) M[r][c] -= f * M[col][c]; rhs[r] -= f * rhs[col]; }
    }
    const sol = new Float64Array(n);
    for (let r = n - 1; r >= 0; r--) { let v = rhs[r]; for (let c = r + 1; c < n; c++) v -= M[r][c] * sol[c]; sol[r] = v / M[r][r]; }
    const U = new Float64Array(nd); free.forEach((q, r) => { U[q] = sol[r]; });
    // 6. member end forces -> N, V, M along each member (no loads between nodes, so V is constant and M linear)
    const res = local.map(({ k, T, dof, L }) => {
      const ug = dof.map((d) => U[d]), ul = T.map((row) => row.reduce((acc, v, q) => acc + v * ug[q], 0));
      const f = k.map((row) => row.reduce((acc, v, q) => acc + v * ul[q], 0));
      return { N: -f[0], V: f[1], M1: -f[2] * hm(), M2: f[5] * hm(), L };  // M in kN*m (lengths were in elements)
    });
    // reactions for the equilibrium check
    let Rx = 0, Ry = 0;
    const R = new Float64Array(nd); local.forEach(({ k, T, dof }, e) => {
      const ug = dof.map((d) => U[d]), ul = T.map((row) => row.reduce((acc, v, q) => acc + v * ug[q], 0));
      const fl = k.map((row) => row.reduce((acc, v, q) => acc + v * ul[q], 0));
      for (let p = 0; p < 6; p++) { let g = 0; for (let r = 0; r < 6; r++) g += T[r][p] * fl[r]; R[dof[p]] += g; }
    });
    fixed.forEach((q) => { if (q % 3 === 0) Rx += R[q]; if (q % 3 === 1) Ry += R[q]; });
    return { nodes, els, depth, res, unstable, Fx, Fy, Rx, Ry };
  }
  function faVal(r, t) {  // value of the chosen quantity at fraction t along a member
    if (faQty === 'N') return r.N;
    if (faQty === 'V') return r.V;
    return r.M1 + (r.M2 - r.M1) * t;
  }
  function showFA() {
    if (!fa || !fa.els.length) return;
    $('pg-fa').hidden = false;
    drawFA();
  }
  function drawFA() {
    const W = nelx * cell + 2 * pad, H = nely * cell + 2 * pad, dpr = window.devicePixelRatio || 1;
    fcv.style.width = W + 'px'; fcv.style.height = H + 'px'; fcv.width = W * dpr; fcv.height = H * dpr;
    const keep = ctx; ctx = fctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = css('--panel'); ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = css('--bg-2'); ctx.fillRect(pad, pad, nelx * cell, nely * cell);
    ctx.globalAlpha = 0.1; drawMaterial(true, true); ctx.globalAlpha = 1;
    ctx.setLineDash([4, 4]); ctx.strokeStyle = css('--dim'); ctx.lineWidth = 1; ctx.strokeRect(pad + 0.5, pad + 0.5, nelx * cell - 1, nely * cell - 1); ctx.setLineDash([]);
    // scale: the largest value is drawn about 7% of the panel height away from its member
    let vmax = 0, where = null;
    fa.res.forEach((r, e) => { for (const t of [0, 1]) { const v = Math.abs(faVal(r, t)); if (v > vmax) { vmax = v; where = [e, t]; } } });
    const sc = vmax > 0 ? 0.07 * nely * cell / vmax : 0, NBd = BANDS.length;
    const colorOf = (v) => BANDS[Math.min(NBd - 1, Math.max(0, Math.floor((v / (vmax || 1) + 1) / 2 * NBd)))];
    fa.els.forEach(([a, b], e) => {
      const A = fa.nodes[a], B = fa.nodes[b], r = fa.res[e];
      const ax = X(A[0]), ay = Y(A[1]), bx = X(B[0]), by = Y(B[1]), L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L;
      const S = 8;
      for (let q = 0; q < S; q++) {
        const t0 = q / S, t1 = (q + 1) / S, v0 = faVal(r, t0), v1 = faVal(r, t1), c = colorOf((v0 + v1) / 2);
        const p0 = [ax + (bx - ax) * t0, ay + (by - ay) * t0], p1 = [ax + (bx - ax) * t1, ay + (by - ay) * t1];
        ctx.fillStyle = `rgba(${c},0.85)`; ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]);
        ctx.lineTo(p1[0] + nx * v1 * sc, p1[1] + ny * v1 * sc); ctx.lineTo(p0[0] + nx * v0 * sc, p0[1] + ny * v0 * sc); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = css('--text'); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    });
    drawSupports(); drawLoads();
    if (where) {  // label the largest value, like the MAX tag in a beam diagram
      const [e, t] = where, [a, b] = fa.els[e], A = fa.nodes[a], B = fa.nodes[b], v = faVal(fa.res[e], t);
      const px = X(A[0] + (B[0] - A[0]) * t), py = Y(A[1] + (B[1] - A[1]) * t);
      ctx.font = '600 12px JetBrains Mono, monospace'; ctx.fillStyle = css('--text'); ctx.textAlign = 'center';
      ctx.fillText('max ' + v.toFixed(2) + (faQty === 'M' ? ' kN·m' : ' kN'), px, py - 8); ctx.beginPath(); ctx.arc(px, py, 3, 0, 7); ctx.fill(); ctx.textAlign = 'start';
    }
    ctx = keep;
    // colour bar and summary
    $('fa-cbar').innerHTML = BANDS.map((c) => `<i style="background:rgb(${c})"></i>`).join('');
    $('fa-ticks').innerHTML = [-1, -0.5, 0, 0.5, 1].map((f) => `<span>${(f * vmax).toFixed(2)}</span>`).join('');
    const mx = (f) => fa.res.reduce((m, r) => Math.max(m, f(r)), 0);
    const Nmax = fa.res.reduce((m, r) => (Math.abs(r.N) > Math.abs(m) ? r.N : m), 0);
    const P = Math.hypot(fa.Fx, fa.Fy);
    const ok = Math.abs(fa.Rx + fa.Fx) < 1e-3 * Math.max(1, P) && Math.abs(fa.Ry + fa.Fy) < 1e-3 * Math.max(1, P);
    $('fa-sum').innerHTML = [
      `<span>${fa.els.length} beam elements, ${fa.nodes.length} nodes. Member depth ${(Math.min(...fa.depth) * hm()).toFixed(2)}–${(Math.max(...fa.depth) * hm()).toFixed(2)} m.</span>`,
      `<span>Max |M| = <b>${mx((r) => Math.max(Math.abs(r.M1), Math.abs(r.M2))).toFixed(2)} kN·m</b> &nbsp; Max |V| = <b>${mx((r) => Math.abs(r.V)).toFixed(2)} kN</b> &nbsp; Max N = <b>${Nmax.toFixed(2)} kN</b> ${Nmax < 0 ? '(compression)' : '(tension)'}</span>`,
      `<span class="${ok ? 'ok' : 'warn'}">Equilibrium check: loads ΣFx = ${fa.Fx.toFixed(2)} kN, ΣFy = ${fa.Fy.toFixed(2)} kN; support reactions ΣRx = ${fa.Rx.toFixed(2)} kN, ΣRy = ${fa.Ry.toFixed(2)} kN ${ok ? '✓' : '✗'}</span>`,
      fa.unstable ? '<span class="warn">⚠ Part of this frame can move freely (for example, held only by sliding supports). Add a ▲ fixed hold under it; the numbers above are not reliable.</span>' : '',
    ].join('');
  }
  document.querySelectorAll('[data-fa]').forEach((b) => b.addEventListener('click', () => {
    faQty = b.dataset.fa; document.querySelectorAll('[data-fa]').forEach((c) => c.classList.toggle('on', c === b)); if (fa) drawFA();
  }));

  function showColorbar() {
    $('pg-cbar').hidden = false;
    $('pg-cbar-bar').innerHTML = BANDS.map((c) => `<i style="background:rgb(${c})"></i>`).join('');
    $('pg-cbar-ticks').innerHTML = Array.from({ length: NB + 1 }, (_, q) => `<span>${q === NB ? '≥' : ''}${(q / NB).toFixed(1)}</span>`).join('');
  }

  function drawMaterial(final, plain) {
    // one sample per screen pixel (incl. retina), bilinear density, hard edge with a 1-pixel anti-aliased band
    const dpr = window.devicePixelRatio || 1, k = final ? Math.max(1, Math.round(cell * dpr)) : 3;  // cheap while running
    const W = nelx * k, H = nely * k;
    if (off.width !== W || off.height !== H) { off.width = W; off.height = H; }
    const img = octx.createImageData(W, H), d = img.data, [r, g, b] = rgb(css('--accent'));
    const contour = !plain && final && view === 'stress' && field;
    const nvAt = (i, j) => field.nv[Math.min(nely, Math.max(0, j)) * (nelx + 1) + Math.min(nelx, Math.max(0, i))];
    const at = (i, j) => x[Math.min(nely - 1, Math.max(0, j)) * nelx + Math.min(nelx - 1, Math.max(0, i))];
    const band = 1.5 / k;  // soft enough to hide the element grid, still a clean edge
    for (let v = 0; v < H; v++) {
      const ey = nely - 1 - ((v + 0.5) / k - 0.5), j0 = Math.floor(ey), fy = ey - j0;
      for (let u = 0; u < W; u++) {
        const ex = (u + 0.5) / k - 0.5, i0 = Math.floor(ex), fx = ex - i0;
        let a = (at(i0, j0) * (1 - fx) + at(i0 + 1, j0) * fx) * (1 - fy) + (at(i0, j0 + 1) * (1 - fx) + at(i0 + 1, j0 + 1) * fx) * fy;
        if (final) a = Math.min(1, Math.max(0, (a - 0.5) / (2 * band) + 0.5));  // crisp outline once done
        const o = 4 * (v * W + u);
        if (contour && a > 0) {
          // nodal stress, bilinear between nodes (node grid is offset half an element from the centres)
          const nx = (u + 0.5) / k, ny = nely - (v + 0.5) / k, ni = Math.floor(nx), nj = Math.floor(ny), gx = nx - ni, gy = ny - nj;
          const sv = (nvAt(ni, nj) * (1 - gx) + nvAt(ni + 1, nj) * gx) * (1 - gy) + (nvAt(ni, nj + 1) * (1 - gx) + nvAt(ni + 1, nj + 1) * gx) * gy;
          const c = BANDS[Math.min(NB - 1, Math.floor(NB * sv / field.top))];
          d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2];
        } else { d[o] = r; d[o + 1] = g; d[o + 2] = b; }
        d[o + 3] = 255 * a;
      }
    }
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = !final;
    ctx.drawImage(off, pad, pad, nelx * cell, nely * cell);
    ctx.imageSmoothingEnabled = true;
  }

  function drawFrame() {
    // faint silhouette for context, then thin line elements coloured by stress, then nodes
    ctx.globalAlpha = 0.13; drawMaterial(true, true); ctx.globalAlpha = 1;
    ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.6, cell * 0.28);
    frame.segs.forEach(({ a, b, s }) => {
      const c = BANDS[Math.min(NB - 1, Math.floor(NB * s / field.top))];
      ctx.strokeStyle = `rgb(${c})`; ctx.beginPath(); ctx.moveTo(X(a[0]), Y(a[1])); ctx.lineTo(X(b[0]), Y(b[1])); ctx.stroke();
    });
    ctx.lineCap = 'butt';
    ctx.fillStyle = css('--text');
    frame.nodes.forEach((p) => { ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), Math.max(1.6, cell * 0.22), 0, 7); ctx.fill(); });
  }

  function draw() {
    const W = nelx * cell + 2 * pad, H = nely * cell + 2 * pad;
    ctx.fillStyle = css('--panel'); ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = css('--bg-2'); ctx.fillRect(pad, pad, nelx * cell, nely * cell);
    const fin = !!(x && !running && opt && opt.state.done);
    document.querySelectorAll('.lg-orange').forEach((e) => { e.style.display = fin && view !== 'shape' ? 'none' : ''; });
    if (x && !(fin && view === 'lines' && frame)) drawMaterial(fin);
    if (fin && view === 'lines' && frame) drawFrame();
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
    drawLoads();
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
    else if (tool === 'load') setLoad(n, loadDir);
    else { supports.delete(n); loads.delete(n); mag.delete(n); }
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

  // ---------- exact values table (step 3): positions in metres, forces in kN
  const DIRS = { down: '↓ down', up: '↑ up', left: '← left', right: '→ right' };
  const fmt = (v) => (+v.toFixed(2)).toString();
  function renderTable() {
    const tb = $('pg-tbl'); if (!tb) return;
    $('pg-grid-note').textContent = `height ${fmt(span / 3)} m · grid ${fmt(hm())} m · positions snap to the grid`;
    const rows = [];
    // holds: single points are editable; a run (fixed edge) is one row
    const runs = [], done = new Set();
    supports.forEach((t, n) => {
      if (done.has(n)) return;
      const [i, j] = ij(n);
      if (i === 0 || i === nelx) {  // side wall run
        const js = []; for (let q = 0; q <= nely; q++) if (supports.has(nid(i, q))) js.push(q);
        if (js.length > 2) { js.forEach((q) => done.add(nid(i, q))); runs.push({ kind: 'wall', i, js }); return; }
      }
      if (j === 0) {
        let a = i, b = i; while (supports.has(nid(a - 1, 0))) a--; while (supports.has(nid(b + 1, 0))) b++;
        if (b - a >= 2) { for (let q = a; q <= b; q++) done.add(nid(q, 0)); runs.push({ kind: 'edge', a, b, t }); return; }
      }
      done.add(n); runs.push({ kind: 'point', n, t, i, j });
    });
    runs.sort((p, q) => (p.i ?? p.a ?? 0) - (q.i ?? q.a ?? 0));
    runs.forEach((r, k) => {
      if (r.kind === 'point') rows.push(`<tr data-s="${r.n}"><td>Hold ${k + 1}</td><td><select data-k="type"><option value="pin"${r.t === 'pin' ? ' selected' : ''}>▲ fixed</option><option value="roller"${r.t === 'roller' ? ' selected' : ''}>△ can slide</option></select></td>
        <td>x = <input type="number" data-k="x" step="0.1" value="${fmt(r.i * hm())}"> m</td><td></td><td></td><td><button class="del" data-del="s" title="Remove">✕</button></td></tr>`);
      else if (r.kind === 'wall') rows.push(`<tr data-wall="${r.i}"><td>Hold ${k + 1}</td><td colspan="4">▲ fixed wall at x = ${fmt(r.i * hm())} m, y = ${fmt(r.js[0] * hm())}–${fmt(r.js[r.js.length - 1] * hm())} m</td><td><button class="del" data-del="wall" title="Remove">✕</button></td></tr>`);
      else rows.push(`<tr data-edge="${r.a},${r.b}"><td>Hold ${k + 1}</td><td colspan="4">${r.t === 'pin' ? '▲ fixed' : '△ can slide'} along the bottom, x = ${fmt(r.a * hm())}–${fmt(r.b * hm())} m</td><td><button class="del" data-del="edge" title="Remove">✕</button></td></tr>`);
    });
    let k = 0;
    loads.forEach((d, n) => {
      const [i, j] = ij(n); k++;
      rows.push(`<tr data-l="${n}"><td>Push ${k}</td><td><select data-k="dir">${Object.entries(DIRS).map(([v, t]) => `<option value="${v}"${v === d ? ' selected' : ''}>${t}</option>`).join('')}</select></td>
        <td>x = <input type="number" data-k="x" step="0.1" value="${fmt(i * hm())}"> m</td>
        <td>y = <input type="number" data-k="y" step="0.1" value="${fmt(j * hm())}"> m</td>
        <td>F = <input type="number" data-k="f" step="1" min="0" value="${fmt(mag.get(n) ?? DEF_F)}"> kN</td><td><button class="del" data-del="l" title="Remove">✕</button></td></tr>`);
    });
    tb.innerHTML = rows.join('') || '<tr><td colspan="6">No holds or pushes yet. Use the buttons below or tap the drawing.</td></tr>';
    // distances between neighbouring single holds on the bottom edge
    const xs = runs.filter((r) => r.kind === 'point' && r.j === 0).map((r) => r.i * hm()).sort((a, b) => a - b);
    $('pg-gaps').textContent = xs.length > 1 ? 'Distance between holds: ' + xs.slice(1).map((v, q) => fmt(v - xs[q]) + ' m').join(', ') : '';
  }
  const gi = (m) => Math.min(nelx, Math.max(0, Math.round(m / hm())));
  const gj = (m) => Math.min(nely, Math.max(0, Math.round(m / hm())));
  function edited() { markCard(null); reset(); start(); }  // re-run right away with the typed values
  $('pg-tbl').addEventListener('change', (e) => {
    const el = e.target, tr = el.closest('tr'); if (!tr) return;
    if (tr.dataset.s) {
      const n = +tr.dataset.s, t = supports.get(n); supports.delete(n);
      if (el.dataset.k === 'type') supports.set(n, el.value);
      else supports.set(nid(gi(+el.value), 0), t);
    } else if (tr.dataset.l) {
      const n = +tr.dataset.l, d = loads.get(n), f = mag.get(n) ?? DEF_F, [i, j] = ij(n);
      if (el.dataset.k === 'dir') loads.set(n, el.value);
      else if (el.dataset.k === 'f') mag.set(n, Math.max(0, +el.value || 0));
      else {
        loads.delete(n); mag.delete(n);
        const nn = el.dataset.k === 'x' ? nid(gi(+el.value), j) : nid(i, gj(+el.value));
        setLoad(nn, d, f);
      }
    }
    edited();
  });
  $('pg-tbl').addEventListener('click', (e) => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    const tr = b.closest('tr');
    if (tr.dataset.s) supports.delete(+tr.dataset.s);
    else if (tr.dataset.l) { loads.delete(+tr.dataset.l); mag.delete(+tr.dataset.l); }
    else if (tr.dataset.wall) { const i = +tr.dataset.wall; for (let q = 0; q <= nely; q++) supports.delete(nid(i, q)); }
    else if (tr.dataset.edge) { const [a, c] = tr.dataset.edge.split(',').map(Number); for (let q = a; q <= c; q++) supports.delete(nid(q, 0)); }
    edited();
  });
  document.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.add === 'support') {
      let i = Math.round(nelx / 2); for (let q = 0; q <= nelx && supports.has(nid(i, 0)); q++) i = (i + 7) % (nelx + 1);
      supports.set(nid(i, 0), 'pin');
    } else {
      let i = Math.round(nelx / 2); for (let q = 0; q <= nelx && loads.has(nid(i, nely)); q++) i = (i + 7) % (nelx + 1);
      setLoad(nid(i, nely), 'down');
    }
    edited();
  }));
  $('pg-span').addEventListener('change', (e) => { span = Math.min(200, Math.max(1, +e.target.value || 12)); e.target.value = span; renderTable(); if (fa) drawFA(); });
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
    view = b.dataset.view;
    document.querySelectorAll('[data-view]').forEach((c) => c.classList.toggle('on', c === b));
    draw();
  }));
  $('pg-reset').addEventListener('click', () => { reset(); setHint('Back to the full block. Press ▶ Run to start again.'); });
  window.addEventListener('resize', () => { resize(); if (fa) drawFA(); });
  document.getElementById('theme-toggle')?.addEventListener('click', () => setTimeout(draw, 0));

  if (window.innerWidth < 700) {  // phones: smaller mesh so it finishes quickly
    $('pg-mesh').value = 'm'; [nelx, nely] = MESHES.m; $('pg-rmin').value = 1.5; $('pg-rmin-v').textContent = '1.5';
  }
  resize();
  // first visit: show a short demo right away
  preset('mbb', true);
})();
