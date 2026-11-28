// topopt.js — JavaScript port of the SIMP + OC optimizer in topopt-2d (src/topopt.py).
// Same Q4 plane-stress element (2x2 Gauss, E0 = 1, nu = 0.3), same modified SIMP,
// same sensitivity / density filters, same OC update with bisection, same stopping rule.
// Mesh: nelx x nely unit squares, y up. Element e = j*nelx + i. Node id = j*(nelx+1) + i,
// DOFs 2*node (x) and 2*node+1 (y) — identical to the Python code.
// Only the linear solver differs: a banded Cholesky factorization, with the nodes renumbered
// column by column internally so the band stays narrow (about 2*nely wide).
(function (root) {
  'use strict';

  function q4KE(nu) {
    const E = 1, c = E / (1 - nu * nu);
    const D = [[c, c * nu, 0], [c * nu, c, 0], [0, 0, c * (1 - nu) / 2]];
    const xy = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const g = 1 / Math.sqrt(3), G = [[-g, -g], [g, -g], [g, g], [-g, g]];
    const KE = Array.from({ length: 8 }, () => new Float64Array(8));
    for (const [xi, eta] of G) {
      const dN = [  // dN/dxi, dN/deta
        [-(1 - eta) / 4, -(1 - xi) / 4], [(1 - eta) / 4, -(1 + xi) / 4],
        [(1 + eta) / 4, (1 + xi) / 4], [-(1 + eta) / 4, (1 - xi) / 4]];
      let J = [[0, 0], [0, 0]];
      for (let a = 0; a < 4; a++) for (let r = 0; r < 2; r++) for (let s = 0; s < 2; s++) J[r][s] += dN[a][r] * xy[a][s];
      const det = J[0][0] * J[1][1] - J[0][1] * J[1][0];
      const Ji = [[J[1][1] / det, -J[0][1] / det], [-J[1][0] / det, J[0][0] / det]];
      const B = [new Float64Array(8), new Float64Array(8), new Float64Array(8)];
      for (let a = 0; a < 4; a++) {
        const dx = Ji[0][0] * dN[a][0] + Ji[0][1] * dN[a][1];
        const dy = Ji[1][0] * dN[a][0] + Ji[1][1] * dN[a][1];
        B[0][2 * a] = dx; B[1][2 * a + 1] = dy; B[2][2 * a] = dy; B[2][2 * a + 1] = dx;
      }
      for (let p = 0; p < 8; p++) for (let q = 0; q < 8; q++) {
        let s = 0;
        for (let r = 0; r < 3; r++) for (let t = 0; t < 3; t++) s += B[r][p] * D[r][t] * B[t][q];
        KE[p][q] += s * det;
      }
    }
    return KE;
  }

  function filterMatrix(nelx, nely, rmin) {
    const r = Math.ceil(rmin) - 1, nel = nelx * nely;
    const rows = Array.from({ length: nel }, () => []);
    const Hs = new Float64Array(nel);
    for (let j = 0; j < nely; j++) for (let i = 0; i < nelx; i++) {
      const e = j * nelx + i;
      for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) {
        const w = rmin - Math.hypot(di, dj);
        if (w <= 0) continue;
        const i2 = i + di, j2 = j + dj;
        if (i2 < 0 || i2 >= nelx || j2 < 0 || j2 >= nely) continue;
        rows[e].push(j2 * nelx + i2, w); Hs[e] += w;
      }
    }
    return { rows: rows.map((a) => Float64Array.from(a)), Hs };
  }
  function applyH(H, v, out) {  // out = H @ v
    for (let e = 0; e < H.rows.length; e++) {
      const r = H.rows[e]; let s = 0;
      for (let k = 0; k < r.length; k += 2) s += r[k + 1] * v[r[k]];
      out[e] = s;
    }
    return out;
  }

  // Optimizer as a step-wise object, so a page can draw after every iteration.
  function create(opts) {
    const o = Object.assign({ volfrac: 0.5, penal: 3, rmin: 1.5, ft: 'sensitivity', E0: 1, Emin: 1e-9,
      nu: 0.3, move: 0.2, tol: 0.01, maxIter: 300 }, opts);
    const { nelx, nely } = o, nel = nelx * nely, nn = (nelx + 1) * (nely + 1), ndof = 2 * nn;
    const KE = q4KE(o.nu), H = filterMatrix(nelx, nely, o.rmin);
    const fixed = new Uint8Array(ndof); (o.fixed || []).forEach((d) => { fixed[d] = 1; });
    const F = Float64Array.from(o.F);
    const solid = o.solid || null, voids = o.void || null;
    const passive = (v) => {
      if (solid) for (let e = 0; e < nel; e++) if (solid[e]) v[e] = 1;
      if (voids) for (let e = 0; e < nel; e++) if (voids[e]) v[e] = 0;
      return v;
    };
    // element DOFs (Python numbering) and internal (column-major) numbering for the band solver
    const edof = new Int32Array(nel * 8);
    for (let j = 0; j < nely; j++) for (let i = 0; i < nelx; i++) {
      const e = j * nelx + i, n0 = j * (nelx + 1) + i;
      const ns = [n0, n0 + 1, n0 + nelx + 2, n0 + nelx + 1];
      for (let a = 0; a < 4; a++) { edof[8 * e + 2 * a] = 2 * ns[a]; edof[8 * e + 2 * a + 1] = 2 * ns[a] + 1; }
    }
    const perm = new Int32Array(ndof);  // python dof -> internal dof
    for (let j = 0; j <= nely; j++) for (let i = 0; i <= nelx; i++) {
      const n = j * (nelx + 1) + i, q = i * (nely + 1) + j;
      perm[2 * n] = 2 * q; perm[2 * n + 1] = 2 * q + 1;
    }
    const bw = 2 * nely + 5, W = bw + 1;
    const A = new Float64Array(ndof * W), b = new Float64Array(ndof), U = new Float64Array(ndof);

    function solve(Ee) {
      A.fill(0); b.fill(0);
      for (let e = 0; e < nel; e++) {
        const s = Ee[e];
        for (let p = 0; p < 8; p++) {
          const P = perm[edof[8 * e + p]];
          for (let q = 0; q < 8; q++) {
            const Q = perm[edof[8 * e + q]];
            if (Q > P) continue;
            A[P * W + (P - Q)] += s * KE[p][q];
          }
        }
      }
      for (let d = 0; d < ndof; d++) {
        const P = perm[d];
        if (fixed[d]) {
          for (let k = 0; k <= bw; k++) { A[P * W + k] = 0; if (P + k < ndof) A[(P + k) * W + k] = 0; }
          A[P * W] = 1; b[P] = 0;
        } else b[P] = F[d];
      }
      // banded Cholesky, A = L L^T, lower band stored as A[r*W + (r-c)]
      for (let r = 0; r < ndof; r++) {
        const c0 = Math.max(0, r - bw);
        for (let c = c0; c <= r; c++) {
          let s = A[r * W + (r - c)];
          const k0 = Math.max(c0, c - bw);
          for (let k = k0; k < c; k++) s -= A[r * W + (r - k)] * A[c * W + (c - k)];
          if (c === r) A[r * W] = Math.sqrt(s);
          else A[r * W + (r - c)] = s / A[c * W];
        }
      }
      for (let r = 0; r < ndof; r++) {  // forward
        let s = b[r];
        for (let k = Math.max(0, r - bw); k < r; k++) s -= A[r * W + (r - k)] * b[k];
        b[r] = s / A[r * W];
      }
      for (let r = ndof - 1; r >= 0; r--) {  // backward
        let s = b[r];
        for (let k = r + 1; k <= Math.min(ndof - 1, r + bw); k++) s -= A[k * W + (k - r)] * b[k];
        b[r] = s / A[r * W];
      }
      for (let d = 0; d < ndof; d++) U[d] = fixed[d] ? 0 : b[perm[d]];
    }

    const x = passive(new Float64Array(nel).fill(o.volfrac));
    let xPhys = Float64Array.from(x);
    const Ee = new Float64Array(nel), ce = new Float64Array(nel), dc = new Float64Array(nel);
    const dv = new Float64Array(nel), tmp = new Float64Array(nel), xnew = new Float64Array(nel);
    let xPhysNew = new Float64Array(nel);
    const state = { it: 0, c: NaN, change: 1, done: false, hist: [], x: xPhys, nelx, nely };

    function step() {
      if (state.done) return state;
      state.it++;
      for (let e = 0; e < nel; e++) Ee[e] = o.Emin + Math.pow(xPhys[e], o.penal) * (o.E0 - o.Emin);
      solve(Ee);
      let c = 0;
      for (let e = 0; e < nel; e++) {
        let s = 0;
        for (let p = 0; p < 8; p++) {
          const up = U[edof[8 * e + p]];
          if (up === 0) continue;
          let t = 0;
          for (let q = 0; q < 8; q++) t += KE[p][q] * U[edof[8 * e + q]];
          s += up * t;
        }
        ce[e] = s; c += Ee[e] * s;
        dc[e] = -o.penal * Math.pow(xPhys[e], o.penal - 1) * (o.E0 - o.Emin) * s;
        dv[e] = 1;
      }
      if (o.ft === 'sensitivity') {
        for (let e = 0; e < nel; e++) tmp[e] = x[e] * dc[e];
        applyH(H, tmp, dc);
        for (let e = 0; e < nel; e++) dc[e] = dc[e] / H.Hs[e] / Math.max(1e-3, x[e]);
      } else {
        for (let e = 0; e < nel; e++) tmp[e] = dc[e] / H.Hs[e];
        applyH(H, tmp, dc);
        for (let e = 0; e < nel; e++) tmp[e] = dv[e] / H.Hs[e];
        applyH(H, tmp, dv);
      }
      let l1 = 0, l2 = 1e9;
      while ((l2 - l1) / (l1 + l2) > 1e-3) {
        const lmid = 0.5 * (l1 + l2);
        for (let e = 0; e < nel; e++) {
          const v = x[e] * Math.sqrt(Math.max(-dc[e], 0) / dv[e] / lmid);
          xnew[e] = Math.min(Math.min(1, x[e] + o.move), Math.max(Math.max(0, x[e] - o.move), v));
        }
        passive(xnew);
        if (o.ft === 'sensitivity') xPhysNew.set(xnew);
        else {
          applyH(H, xnew, xPhysNew);
          for (let e = 0; e < nel; e++) xPhysNew[e] /= H.Hs[e];
          passive(xPhysNew);
        }
        let sum = 0; for (let e = 0; e < nel; e++) sum += xPhysNew[e];
        if (sum > o.volfrac * nel) l1 = lmid; else l2 = lmid;
      }
      let change = 0;
      for (let e = 0; e < nel; e++) change = Math.max(change, Math.abs(xnew[e] - x[e]));
      x.set(xnew); const t = xPhys; xPhys = xPhysNew; xPhysNew = t;
      state.c = c; state.change = change; state.hist.push(c); state.x = xPhys;
      if (change < o.tol || state.it >= o.maxIter) state.done = true;
      return state;
    }
    return { step, state, U, ndof };
  }

  const api = { create, q4KE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TopOpt = api;
})(this);
