import type { Tensor, Index } from '@danielsimonjr/mathts-tensor';

/**
 * SVD reverse-mode adjoint.
 *
 * Inputs (row-major Float64Arrays):
 *   U  : m × k
 *   s  : k         (singular values, descending)
 *   Vt : k × n     (Vt = V^T in the standard A = U Σ V^T convention)
 *   dU : m × k
 *   dS : k
 *   dVt: k × n
 *
 * Returns dA (m × n).
 *
 * Tolerance: REL_TOL = 1e-10. F[i,j] is zeroed when |s_j − s_i| / max(|s|)
 * < REL_TOL (degenerate / near-degenerate singular pair). Likewise the
 * "sum" denominator s_j + s_i is masked when both are ~0. The rectangular
 * 1/s correction terms are masked when s_i / max(|s|) < REL_TOL.
 */
export function _svdBackward(
  U: Float64Array,
  s: Float64Array,
  Vt: Float64Array,
  dU: Float64Array,
  dS: Float64Array,
  dVt: Float64Array,
  m: number,
  n: number,
  k: number
): Float64Array {
  const REL_TOL = 1e-10;
  let sMax = 0;
  for (let i = 0; i < k; i++) {
    const a = Math.abs(s[i]);
    if (a > sMax) sMax = a;
  }
  const tolAbs = REL_TOL * (sMax > 0 ? sMax : 1);

  // Compute V from Vt: V[i, j] = Vt[j, i], shape n × k.
  const V = new Float64Array(n * k);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < k; j++) {
      V[i * k + j] = Vt[j * n + i];
    }
  }
  // Compute dV (n × k) from dVt (k × n) by transposing.
  const dV = new Float64Array(n * k);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < k; j++) {
      dV[i * k + j] = dVt[j * n + i];
    }
  }

  // UtU_grad = U^T · dU  (k × k)
  const UtdU = _matmulMNK(U, dU, m, k, k, /*aT=*/ true, /*bT=*/ false);
  // VtdV = V^T · dV  (k × k)
  const VtdV = _matmulMNK(V, dV, n, k, k, /*aT=*/ true, /*bT=*/ false);

  // skew parts: α = (UtdU − UtdU^T) / 2, β = (VtdV − VtdV^T) / 2
  // Build C (k × k):
  //   C[i,i] = dS[i]
  //   C[i,j] = (α[i,j] + β[i,j]) / (s_j − s_i)
  //          + (α[i,j] − β[i,j]) / (s_j + s_i)        for i ≠ j
  // with degeneracy masking on each denominator.
  const C = new Float64Array(k * k);
  for (let i = 0; i < k; i++) {
    for (let j = 0; j < k; j++) {
      if (i === j) {
        C[i * k + j] = dS[i];
      } else {
        const alpha = (UtdU[i * k + j] - UtdU[j * k + i]) * 0.5;
        const beta = (VtdV[i * k + j] - VtdV[j * k + i]) * 0.5;
        const denomDiff = s[j] - s[i];
        const denomSum = s[j] + s[i];
        let term = 0;
        if (Math.abs(denomDiff) > tolAbs) {
          term += (alpha + beta) / denomDiff;
        }
        if (Math.abs(denomSum) > tolAbs) {
          term += (alpha - beta) / denomSum;
        }
        C[i * k + j] = term;
      }
    }
  }

  // dA_in = U · C · V^T  (m × n)
  // UC = U · C  (m × k)
  const UC = _matmulMNK(U, C, m, k, k, false, false);
  // dA_in = UC · Vt  (where Vt is already V^T, shape k × n)
  const dA = _matmulMNK(UC, Vt, m, k, n, false, false);

  // Rectangular correction: when m > k (i.e. m > n), there's an out-of-subspace
  // contribution: dA += (I − U U^T) · dU · diag(1/s) · V^T
  // Equivalently: dU_perp = dU − U · (U^T · dU); then dA += dU_perp · diag(1/s) · V^T.
  if (m > k) {
    // dU_perp = dU − U · UtdU   (m × k)
    const UUtdU = _matmulMNK(U, UtdU, m, k, k, false, false); // (m × k)
    const dUperp = new Float64Array(m * k);
    for (let i = 0; i < m * k; i++) dUperp[i] = dU[i] - UUtdU[i];
    // Scale columns by 1/s_j (masked).
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < k; j++) {
        const sj = s[j];
        if (Math.abs(sj) > tolAbs) {
          dUperp[i * k + j] /= sj;
        } else {
          dUperp[i * k + j] = 0;
        }
      }
    }
    // dA += dUperp · Vt   (m × n)
    const corr = _matmulMNK(dUperp, Vt, m, k, n, false, false);
    for (let i = 0; i < dA.length; i++) dA[i] += corr[i];
  }

  // Rectangular correction: when n > k (i.e. n > m), symmetric for V.
  // dA += U · diag(1/s) · (dVt − Vt · (V · Vt^T))  -- but easier:
  // dV_perp = dV − V · (V^T · dV) = dV − V · VtdV    (n × k)
  // dA += U · diag(1/s) · dV_perp^T
  if (n > k) {
    const VVtdV = _matmulMNK(V, VtdV, n, k, k, false, false); // (n × k)
    const dVperp = new Float64Array(n * k);
    for (let i = 0; i < n * k; i++) dVperp[i] = dV[i] - VVtdV[i];
    // Scale columns by 1/s_j (masked).
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < k; j++) {
        const sj = s[j];
        if (Math.abs(sj) > tolAbs) {
          dVperp[i * k + j] /= sj;
        } else {
          dVperp[i * k + j] = 0;
        }
      }
    }
    // dA += U · dVperp^T   (m × n)
    // U is m × k; dVperp is n × k; dVperp^T is k × n.
    const corr = _matmulMNK(U, dVperp, m, k, n, false, true);
    for (let i = 0; i < dA.length; i++) dA[i] += corr[i];
  }

  return dA;
}

/**
 * Symmetric-eigendecomposition reverse-mode adjoint.
 *
 * Inputs (row-major Float64Arrays):
 *   U     : n × n  (columns are eigenvectors; U is orthogonal)
 *   lam   : n      (eigenvalues, real)
 *   dU    : n × n  (upstream adjoint of U)
 *   dLam  : n      (upstream adjoint of λ)
 *
 * Returns dA (n × n), symmetrised so the gradient lives on the symmetric
 * manifold (matching the symmetric primal).
 *
 * Tolerance: REL_TOL = 1e-10. F[i,j] is zeroed when |λ_j − λ_i| / max(|λ|)
 * < REL_TOL.
 */
export function _eigSymBackward(
  U: Float64Array,
  lam: Float64Array,
  dU: Float64Array,
  dLam: Float64Array,
  n: number
): Float64Array {
  const REL_TOL = 1e-10;
  let lamMax = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(lam[i]);
    if (a > lamMax) lamMax = a;
  }
  const tolAbs = REL_TOL * (lamMax > 0 ? lamMax : 1);

  // UtdU = U^T · dU   (n × n)
  const UtdU = _matmulMNK(U, dU, n, n, n, true, false);

  // M = diag(dLam) + F ∘ (U^T · dU)
  // F[i,j] = 1/(λ_j − λ_i) for i ≠ j, masked at near-degeneracies.
  const M = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) {
        M[i * n + j] = dLam[i];
      } else {
        const denom = lam[j] - lam[i];
        if (Math.abs(denom) > tolAbs) {
          M[i * n + j] = UtdU[i * n + j] / denom;
        } else {
          M[i * n + j] = 0;
        }
      }
    }
  }

  // dA_raw = U · M · U^T   (n × n)
  const UM = _matmulMNK(U, M, n, n, n, false, false);
  const dAraw = _matmulMNK(UM, U, n, n, n, false, true);

  // Symmetrise: dA = (dA_raw + dA_raw^T) / 2
  const dA = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      dA[i * n + j] = (dAraw[i * n + j] + dAraw[j * n + i]) * 0.5;
    }
  }
  return dA;
}

/**
 * General (non-symmetric) eigendecomposition reverse-mode adjoint.
 *
 * For A = V · diag(λ) · V^{-1} (V columns are right eigenvectors, all real,
 * each column unit-normalised by the underlying primitive), the adjoint is
 * (Boeddeker et al. 2017 / arXiv:1701.00392 Eq. 4.77; PyTorch
 * `linalg_eig_backward` is the canonical implementation):
 *
 *   Let VtdV = V^T · dV.
 *   Correct for unit-norm gauge: VtdV ← VtdV − V^T · V · diag(diag(VtdV))
 *     (this projects onto the tangent space at V^T·V of column-unit-norm
 *     matrices; otherwise the formula assumes V's normalisation is a free
 *     parameter and gives the wrong result for losses sensitive to scaling.)
 *   E[i,j] = 1 / (λ_j − λ_i)  for i ≠ j, 0 otherwise (with degeneracy mask)
 *   M = E ∘ VtdV (off-diagonal); M's diagonal is replaced with dλ.
 *   dA = V^{-T} · M · V^T
 *
 * Inputs (row-major Float64Arrays):
 *   V     : n × n  (columns are right eigenvectors, each unit-norm)
 *   vInv  : n × n  (V^{-1}, precomputed by caller)
 *   lam   : n      (real eigenvalues)
 *   dV    : n × n  (upstream adjoint of V)
 *   dLam  : n      (upstream adjoint of λ)
 *
 * Returns dA (n × n).
 *
 * Tolerance: REL_TOL = 1e-10. E[i,j] is zeroed when |λ_j − λ_i| / max(|λ|)
 * < REL_TOL.
 */
export function _eigGeneralBackward(
  V: Float64Array,
  vInv: Float64Array,
  lam: Float64Array,
  dV: Float64Array,
  dLam: Float64Array,
  n: number
): Float64Array {
  const REL_TOL = 1e-10;
  let lamMax = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(lam[i]);
    if (a > lamMax) lamMax = a;
  }
  const tolAbs = REL_TOL * (lamMax > 0 ? lamMax : 1);

  // VtdV = V^T · dV   (n × n)
  const VtdV = _matmulMNK(V, dV, n, n, n, true, false);

  // Gauge correction for unit-norm V: subtract V^T · V · diag(diag(VtdV)).
  // Equivalently: subtract from VtdV[i,j] the value (V^T·V)[i,j] · diag(VtdV)[j].
  // Compute VtV[i,j] = sum_k V[k,i] * V[k,j] = (V^T · V)[i,j].
  const VtV = _matmulMNK(V, V, n, n, n, true, false);
  // Snapshot the diagonal of VtdV BEFORE in-place modification (otherwise the
  // j-th column lookup reads an already-modified value).
  const diagVtdV = new Float64Array(n);
  for (let i = 0; i < n; i++) diagVtdV[i] = VtdV[i * n + i];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      VtdV[i * n + j] -= VtV[i * n + j] * diagVtdV[j];
    }
  }

  // M = diag(dLam) on the diagonal + E ∘ VtdV off-diagonal.
  const M = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) {
        M[i * n + j] = dLam[i];
      } else {
        const denom = lam[j] - lam[i];
        if (Math.abs(denom) > tolAbs) {
          M[i * n + j] = VtdV[i * n + j] / denom;
        } else {
          M[i * n + j] = 0;
        }
      }
    }
  }

  // dA = V^{-T} · M · V^T
  // V^{-T} is (vInv)^T physically; use the transpose flag in _matmulMNK.
  const VinvT_M = _matmulMNK(vInv, M, n, n, n, true, false);
  const dA = _matmulMNK(VinvT_M, V, n, n, n, false, true);
  return dA;
}

/**
 * Compute V^{-1} via partial-pivoting LU and reject defective inputs via a
 * cond_∞(V) bound.
 *
 * Returns the inverse as a row-major Float64Array, OR null if
 * cond_∞(V) = ||V||_∞ · ||V^{-1}||_∞ exceeds `maxCond`. Also returns null if
 * a pivot is exactly zero (singular V).
 */
export function _invertWithCondCheck(
  V: Float64Array,
  n: number,
  maxCond: number
): Float64Array | null {
  const LU = new Float64Array(V);
  const perm = new Int32Array(n);
  for (let i = 0; i < n; i++) perm[i] = i;

  let pivotEpsScale = 0;
  for (let i = 0; i < n * n; i++) {
    const a = Math.abs(V[i]);
    if (a > pivotEpsScale) pivotEpsScale = a;
  }
  const singularEps = pivotEpsScale === 0 ? 0 : pivotEpsScale * 1e-300;

  for (let k = 0; k < n; k++) {
    let maxVal = Math.abs(LU[k * n + k]);
    let maxIdx = k;
    for (let i = k + 1; i < n; i++) {
      const v = Math.abs(LU[i * n + k]);
      if (v > maxVal) {
        maxVal = v;
        maxIdx = i;
      }
    }
    if (maxIdx !== k) {
      for (let j = 0; j < n; j++) {
        const tmp = LU[k * n + j];
        LU[k * n + j] = LU[maxIdx * n + j];
        LU[maxIdx * n + j] = tmp;
      }
      const t = perm[k];
      perm[k] = perm[maxIdx];
      perm[maxIdx] = t;
    }
    const pivot = LU[k * n + k];
    if (!Number.isFinite(pivot) || Math.abs(pivot) <= singularEps) {
      return null;
    }
    for (let i = k + 1; i < n; i++) {
      LU[i * n + k] /= pivot;
      const lik = LU[i * n + k];
      for (let j = k + 1; j < n; j++) {
        LU[i * n + j] -= lik * LU[k * n + j];
      }
    }
  }

  // Solve V · X = I (column-by-column) using the LU decomposition.
  const inv = new Float64Array(n * n);
  const y = new Float64Array(n);
  for (let col = 0; col < n; col++) {
    for (let i = 0; i < n; i++) {
      // Right-hand side: e_col permuted: b[i] = (i row of perm) == col ? 1 : 0
      // i.e. b[i] = 1 iff perm[i] === col.
      y[i] = perm[i] === col ? 1 : 0;
    }
    // Forward solve L · y' = b (L is unit lower).
    for (let i = 0; i < n; i++) {
      let s = y[i];
      for (let j = 0; j < i; j++) s -= LU[i * n + j] * y[j];
      y[i] = s;
    }
    // Back solve U · x = y'.
    for (let i = n - 1; i >= 0; i--) {
      let s = y[i];
      for (let j = i + 1; j < n; j++) s -= LU[i * n + j] * inv[j * n + col];
      inv[i * n + col] = s / LU[i * n + i];
    }
  }

  // cond_∞(V) ≈ ||V||_∞ · ||V^{-1}||_∞ (max absolute row sum on each).
  let normV = 0;
  let normInv = 0;
  for (let i = 0; i < n; i++) {
    let rowV = 0;
    let rowI = 0;
    for (let j = 0; j < n; j++) {
      rowV += Math.abs(V[i * n + j]);
      const inv_ij = inv[i * n + j];
      if (!Number.isFinite(inv_ij)) return null;
      rowI += Math.abs(inv_ij);
    }
    if (rowV > normV) normV = rowV;
    if (rowI > normInv) normInv = rowI;
  }
  const cond = normV * normInv;
  if (!Number.isFinite(cond) || cond > maxCond) return null;
  return inv;
}

/**
 * Plain row-major matrix multiply with optional per-operand transposition.
 *
 *   C = (A^aT) · (B^bT)
 *
 * Logical dims: A is (M × K) after optional transpose; B is (K × N) after
 * optional transpose; C is (M × N).
 *
 * `aT=true` means the physical A is stored as (K × M) row-major (we treat
 * it as A^T which is M × K). Likewise for `bT`.
 */
function _matmulMNK(
  A: Float64Array,
  B: Float64Array,
  M: number,
  K: number,
  N: number,
  aT: boolean,
  bT: boolean
): Float64Array {
  const C = new Float64Array(M * N);
  // Logical access helpers:
  //   aGet(i, q) = A^aT[i, q]
  //   bGet(q, j) = B^bT[q, j]
  // If aT=false: A is M × K row-major, A^aT[i, q] = A[i*K + q]
  // If aT=true:  physical A is K × M row-major, A^T[i, q] = A[q*M + i]
  // Similarly for B.
  for (let i = 0; i < M; i++) {
    for (let j = 0; j < N; j++) {
      let sum = 0;
      for (let q = 0; q < K; q++) {
        const aVal = aT ? A[q * M + i] : A[i * K + q];
        const bVal = bT ? B[j * K + q] : B[q * N + j];
        sum += aVal * bVal;
      }
      C[i * N + j] = sum;
    }
  }
  return C;
}

/**
 * Given a Tensor whose axisLabels are some permutation of `targetLabels`,
 * return a Float64Array whose data is permuted so the axes are in the order
 * dictated by `targetLabels`.
 *
 * Both `tensor.axisLabels` and `targetLabels` must cover the same set of
 * Index objects (matched by `Index.matches`).
 */
export function _scatterToOriginalAxes(
  tensor: Tensor,
  targetLabels: ReadonlyArray<Index>
): Float64Array {
  const currentLabels = tensor.axisLabels!;
  const rank = targetLabels.length;

  // Build permutation: perm[i] = j means "output axis i comes from input axis j".
  // I.e. targetLabels[i] == currentLabels[perm[i]].
  const perm: number[] = new Array(rank);
  for (let i = 0; i < rank; i++) {
    const j = currentLabels.findIndex((lbl) => lbl.matches(targetLabels[i]));
    if (j === -1) {
      throw new Error(
        `_scatterToOriginalAxes: target label ${targetLabels[i].toString()} ` +
          `not found in tensor axisLabels`
      );
    }
    perm[i] = j;
  }

  // Check if the permutation is identity (axes already in order).
  const isIdentity = perm.every((j, i) => j === i);
  if (isIdentity) {
    return new Float64Array(tensor.data);
  }

  // Use Tensor.transpose to permute axes.
  // transpose(perm) maps: output axis i ← input axis perm[i].
  const permuted = tensor.transpose(perm);
  return new Float64Array(permuted.data);
}

/**
 * Batched matrix multiply: Y[...ij] = Σ_k A[...ik] * B[...kj].
 *
 * `aShape` is [...batch, m, k], `bShape` is [...batch, k, n].
 * Returns Y with shape [...batch, m, n].
 *
 * Uses cache-friendly `i-q-j` row-major loops with 4-way `j` unrolling so both
 * `B[q, j]` and `Y[i, j]` are unit-stride and accumulation order over `q = 0..k-1`
 * stays bit-identical to `i-j-q`.
 */
export function _batchedMatmul(
  aData: Float64Array,
  bData: Float64Array,
  aShape: ReadonlyArray<number>,
  bShape: ReadonlyArray<number>
): Float64Array {
  const rank = aShape.length;
  const batchRank = rank - 2;
  const m = aShape[rank - 2];
  const k = aShape[rank - 1];
  const n = bShape[rank - 1];

  let batchSize = 1;
  for (let b = 0; b < batchRank; b++) batchSize *= aShape[b];

  const yData = new Float64Array(batchSize * m * n);
  const mk = m * k;
  const kn = k * n;
  const mn = m * n;

  for (let batch = 0; batch < batchSize; batch++) {
    const aOff = batch * mk;
    const bOff = batch * kn;
    const yOff = batch * mn;
    for (let i = 0; i < m; i++) {
      const aRow = aOff + i * k;
      const yRow = yOff + i * n;
      for (let q = 0; q < k; q++) {
        const aiq = aData[aRow + q];
        const bRow = bOff + q * n;
        let j = 0;
        for (; j + 3 < n; j += 4) {
          yData[yRow + j] += aiq * bData[bRow + j];
          yData[yRow + j + 1] += aiq * bData[bRow + j + 1];
          yData[yRow + j + 2] += aiq * bData[bRow + j + 2];
          yData[yRow + j + 3] += aiq * bData[bRow + j + 3];
        }
        for (; j < n; j++) {
          yData[yRow + j] += aiq * bData[bRow + j];
        }
      }
    }
  }

  return yData;
}

/**
 * In-place accumulation of batched matmul gradient w.r.t. A:
 *   outSlot[...ik] += Σ_j dY[...ij] * B[...kj]   (= dY @ Bᵀ per batch slice)
 *
 * Uses 2-column blocking across `q` so `dY[i, j]` is loaded once per two `B` rows
 * while preserving exact left-to-right `j = 0..n-1` dot-product order.
 */
export function _batchedMatmulGradAInto(
  dYData: Float64Array,
  bData: Float64Array,
  yShape: ReadonlyArray<number>,
  bShape: ReadonlyArray<number>,
  outSlot: Float64Array
): void {
  const rank = yShape.length;
  const batchRank = rank - 2;
  const m = yShape[rank - 2];
  const n = yShape[rank - 1];
  const k = bShape[rank - 2];

  let batchSize = 1;
  for (let b = 0; b < batchRank; b++) batchSize *= yShape[b];

  const mn = m * n;
  const kn = k * n;
  const mk = m * k;

  for (let batch = 0; batch < batchSize; batch++) {
    const dYOff = batch * mn;
    const bOff = batch * kn;
    const dAOff = batch * mk;
    for (let i = 0; i < m; i++) {
      const dYRow = dYOff + i * n;
      const dARow = dAOff + i * k;
      let q = 0;
      for (; q + 1 < k; q += 2) {
        const bRow0 = bOff + q * n;
        const bRow1 = bRow0 + n;
        let s0 = 0;
        let s1 = 0;
        for (let j = 0; j < n; j++) {
          const dy = dYData[dYRow + j];
          s0 += dy * bData[bRow0 + j];
          s1 += dy * bData[bRow1 + j];
        }
        outSlot[dARow + q] += s0;
        outSlot[dARow + q + 1] += s1;
      }
      if (q < k) {
        const bRow0 = bOff + q * n;
        let s0 = 0;
        for (let j = 0; j < n; j++) {
          s0 += dYData[dYRow + j] * bData[bRow0 + j];
        }
        outSlot[dARow + q] += s0;
      }
    }
  }
}

/**
 * Gradient of batched matmul w.r.t. A:
 *   dA[...ik] = Σ_j dY[...ij] * B[...kj]   (= dY @ Bᵀ per batch slice)
 *
 * `yShape` is [...batch, m, n], `bShape` is [...batch, k, n].
 * Returns dA with shape [...batch, m, k].
 */
export function _batchedMatmulGradA(
  dYData: Float64Array,
  bData: Float64Array,
  yShape: ReadonlyArray<number>,
  bShape: ReadonlyArray<number>
): Float64Array {
  const rank = yShape.length;
  const batchRank = rank - 2;
  const m = yShape[rank - 2];
  const k = bShape[rank - 2];
  let batchSize = 1;
  for (let b = 0; b < batchRank; b++) batchSize *= yShape[b];
  const dAData = new Float64Array(batchSize * m * k);
  _batchedMatmulGradAInto(dYData, bData, yShape, bShape, dAData);
  return dAData;
}

/**
 * In-place accumulation of batched matmul gradient w.r.t. B:
 *   outSlot[...kj] += Σ_i A[...ik] * dY[...ij]   (= Aᵀ @ dY per batch slice)
 *
 * Uses cache-friendly `i-q-j` row-major loops with 4-way `j` unrolling so `A`,
 * `dY`, and `outSlot` are all accessed with unit stride.
 */
export function _batchedMatmulGradBInto(
  aData: Float64Array,
  dYData: Float64Array,
  aShape: ReadonlyArray<number>,
  yShape: ReadonlyArray<number>,
  outSlot: Float64Array
): void {
  const rank = aShape.length;
  const batchRank = rank - 2;
  const m = aShape[rank - 2];
  const k = aShape[rank - 1];
  const n = yShape[rank - 1];

  let batchSize = 1;
  for (let b = 0; b < batchRank; b++) batchSize *= aShape[b];

  const mk = m * k;
  const mn = m * n;
  const kn = k * n;

  for (let batch = 0; batch < batchSize; batch++) {
    const aOff = batch * mk;
    const dYOff = batch * mn;
    const dBOff = batch * kn;
    for (let i = 0; i < m; i++) {
      const aRow = aOff + i * k;
      const dYRow = dYOff + i * n;
      for (let q = 0; q < k; q++) {
        const aiq = aData[aRow + q];
        const dBRow = dBOff + q * n;
        let j = 0;
        for (; j + 3 < n; j += 4) {
          outSlot[dBRow + j] += aiq * dYData[dYRow + j];
          outSlot[dBRow + j + 1] += aiq * dYData[dYRow + j + 1];
          outSlot[dBRow + j + 2] += aiq * dYData[dYRow + j + 2];
          outSlot[dBRow + j + 3] += aiq * dYData[dYRow + j + 3];
        }
        for (; j < n; j++) {
          outSlot[dBRow + j] += aiq * dYData[dYRow + j];
        }
      }
    }
  }
}

/**
 * Gradient of batched matmul w.r.t. B:
 *   dB[...kj] = Σ_i A[...ik] * dY[...ij]   (= Aᵀ @ dY per batch slice)
 *
 * `aShape` is [...batch, m, k], `yShape` is [...batch, m, n].
 * Returns dB with shape [...batch, k, n].
 */
export function _batchedMatmulGradB(
  aData: Float64Array,
  dYData: Float64Array,
  aShape: ReadonlyArray<number>,
  yShape: ReadonlyArray<number>
): Float64Array {
  const rank = aShape.length;
  const batchRank = rank - 2;
  const k = aShape[rank - 1];
  const n = yShape[rank - 1];
  let batchSize = 1;
  for (let b = 0; b < batchRank; b++) batchSize *= aShape[b];
  const dBData = new Float64Array(batchSize * k * n);
  _batchedMatmulGradBInto(aData, dYData, aShape, yShape, dBData);
  return dBData;
}
