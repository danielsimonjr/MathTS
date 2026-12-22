/**
 * Second half of MATLAB `gallery` test matrices (`'lehmer'` through `'wilk'`)
 * and the main {@link gallery} dispatcher (#1705).
 *
 * @packageDocumentation
 */

import { Complex, mulberry32 } from '@danielsimonjr/mathts-core';
import {
  assertFiniteInt,
  requireFiniteNumber,
  assertMatrixElements,
  requireNonNegInt,
  assertPosInt,
  eye2D,
  parseRealVector,
  typeNameOf,
  zeros2D,
} from './matrix-input.js';
import {
  gallery3,
  gallery5,
  galleryCauchy,
  galleryChebspec,
  galleryChebvand,
  galleryChow,
  galleryClement,
  galleryCompan,
  galleryCondex,
  galleryCycol,
  galleryDorr,
  galleryDramadah,
  galleryFiedler,
  galleryForsythe,
  galleryFrank,
  galleryGearmat,
  galleryGrcar,
  galleryHanowa,
  galleryHilb,
  galleryInvhess,
  galleryInvol,
  galleryIpjfact,
  galleryJordbloc,
  galleryKahan,
  galleryKms,
  galleryKrylov,
  galleryLauchli,
  parseMatrixShapeArg,
} from './gallery-core.js';
import { wilkinson } from './matlab-constructors.js';

/** Canonical MATLAB `gallery` matrix names supported by {@link gallery}. */
export type GalleryName =
  | 'cauchy'
  | 'chebspec'
  | 'chebvand'
  | 'chow'
  | 'clement'
  | 'compan'
  | 'condex'
  | 'cycol'
  | 'dorr'
  | 'dramadah'
  | 'fiedler'
  | 'forsythe'
  | 'frank'
  | 'gearmat'
  | 'grcar'
  | 'hanowa'
  | 'hilb'
  | 'invhess'
  | 'invol'
  | 'ipjfact'
  | 'jordbloc'
  | 'kahan'
  | 'kms'
  | 'krylov'
  | 'lauchli'
  | 'lehmer'
  | 'lesp'
  | 'lotkin'
  | 'minij'
  | 'moler'
  | 'neumann'
  | 'orthog'
  | 'parter'
  | 'pei'
  | 'poisson'
  | 'prolate'
  | 'randhess'
  | 'redheff'
  | 'riemann'
  | 'ris'
  | 'smoke'
  | 'toeppd'
  | 'toeppen'
  | 'tridiag'
  | 'triw'
  | 'wathen'
  | 'wilk';

/** `gallery('lehmer', n)`: Symmetric positive definite `A[i][j] = min(i+1,j+1)/max(i+1,j+1)`. */
function galleryLehmer(nArg: unknown): number[][] {
  const n = requireNonNegInt("gallery('lehmer')", 'n', nArg);
  assertMatrixElements("gallery('lehmer')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = (Math.min(i, j) + 1) / (Math.max(i, j) + 1);
    }
  }
  return out;
}

/** `gallery('lesp', n)`: Tridiagonal matrix with real negative, sensitive eigenvalues. */
function galleryLesp(nArg: unknown): number[][] {
  const n = requireNonNegInt("gallery('lesp')", 'n', nArg);
  assertMatrixElements("gallery('lesp')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    out[i][i] = -(2 * (i + 1) + 3);
    if (i > 0) out[i][i - 1] = 1 / (i + 1);
    if (i + 1 < n) out[i][i + 1] = i + 2;
  }
  return out;
}

/** `gallery('lotkin', n)`: Hilbert matrix with first row replaced by all `1`s. */
function galleryLotkin(nArg: unknown): number[][] {
  const n = requireNonNegInt("gallery('lotkin')", 'n', nArg);
  assertMatrixElements("gallery('lotkin')", n, n);
  const out = galleryHilb(n);
  if (n > 0) {
    for (let j = 0; j < n; j++) out[0][j] = 1;
  }
  return out;
}

/** `gallery('minij', n)`: Symmetric positive definite matrix `A[i][j] = min(i, j) + 1`. */
function galleryMinij(nArg: unknown): number[][] {
  const n = requireNonNegInt("gallery('minij')", 'n', nArg);
  assertMatrixElements("gallery('minij')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = Math.min(i, j) + 1;
    }
  }
  return out;
}

/** `gallery('moler', n, alpha=-1)`: Symmetric positive definite `L·Lᵀ` Moler matrix. */
function galleryMoler(nArg: unknown, alphaArg: unknown = -1): number[][] {
  const n = requireNonNegInt("gallery('moler')", 'n', nArg);
  const alpha = requireFiniteNumber("gallery('moler')", 'alpha', alphaArg);
  assertMatrixElements("gallery('moler')", n, n);
  const out = zeros2D(n, n);
  const a2 = alpha * alpha;
  for (let i = 0; i < n; i++) {
    out[i][i] = i * a2 + 1;
    for (let j = i + 1; j < n; j++) {
      const val = i * a2 + alpha;
      out[i][j] = val;
      out[j][i] = val;
    }
  }
  return out;
}

/** Build 1-D Neumann finite-difference matrix `T_m` with zero row sums. */
function neumann1D(m: number): number[][] {
  const t = zeros2D(m, m);
  if (m <= 1) return t;
  for (let i = 0; i < m; i++) {
    t[i][i] = 2;
    if (i > 0) t[i][i - 1] = -1;
    if (i + 1 < m) t[i][i + 1] = -1;
  }
  t[0][1] = -2;
  t[m - 1][m - 2] = -2;
  return t;
}

/** `gallery('neumann', n | [m1, m2])`: Singular 5-point discrete Neumann Laplacian. */
function galleryNeumann(nArg: unknown): number[][] {
  let m1: number;
  let m2: number;
  if (typeof nArg === 'number') {
    const n = assertPosInt("gallery('neumann')", 'n', nArg);
    const root = Math.round(Math.sqrt(n));
    if (root * root !== n) {
      throw new RangeError(`gallery('neumann'): n is not a perfect square, got ${n}`);
    }
    m1 = root;
    m2 = root;
  } else if (Array.isArray(nArg) && nArg.length === 2) {
    m1 = assertPosInt("gallery('neumann')", 'n[0]', nArg[0]);
    m2 = assertPosInt("gallery('neumann')", 'n[1]', nArg[1]);
  } else {
    throw new TypeError(
      `gallery('neumann'): expected a perfect-square integer or [m1, m2], got ${typeNameOf(nArg)}`
    );
  }
  const N = m1 * m2;
  assertMatrixElements("gallery('neumann')", N, N);
  const T1 = neumann1D(m1);
  const T2 = neumann1D(m2);
  // A = kron(T2, I_m1) + kron(I_m2, T1)
  const out = zeros2D(N, N);
  for (let bRow = 0; bRow < m2; bRow++) {
    for (let bCol = 0; bCol < m2; bCol++) {
      const t2Val = T2[bRow][bCol];
      if (t2Val !== 0) {
        for (let k = 0; k < m1; k++) {
          out[bRow * m1 + k][bCol * m1 + k] += t2Val;
        }
      }
    }
    for (let r = 0; r < m1; r++) {
      for (let c = 0; c < m1; c++) {
        const t1Val = T1[r][c];
        if (t1Val !== 0) {
          out[bRow * m1 + r][bRow * m1 + c] += t1Val;
        }
      }
    }
  }
  return out;
}

/** `gallery('orthog', n, k=1)`: Orthogonal (or unitary for `k=3`) test matrices. */
function galleryOrthog(nArg: unknown, kArg: unknown = 1): number[][] | Complex[][] {
  const n = assertPosInt("gallery('orthog')", 'n', nArg);
  const k = assertFiniteInt("gallery('orthog')", 'k', kArg);
  if (![1, 2, 3, 4, 5, 6, -1, -2].includes(k)) {
    throw new RangeError(`gallery('orthog'): k must be one of 1, 2, 3, 4, 5, 6, -1, -2; got ${k}`);
  }
  assertMatrixElements("gallery('orthog')", n, n);

  if (k === 3) {
    const scale = 1 / Math.sqrt(n);
    return Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => {
        const angle = (2 * Math.PI * i * j) / n;
        return new Complex(scale * Math.cos(angle), scale * Math.sin(angle));
      })
    );
  }

  const out = zeros2D(n, n);
  if (k === 1) {
    const scale = Math.sqrt(2 / (n + 1));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        out[i][j] = scale * Math.sin(((i + 1) * (j + 1) * Math.PI) / (n + 1));
      }
    }
    return out;
  }
  if (k === 2) {
    const scale = 2 / Math.sqrt(2 * n + 1);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        out[i][j] = scale * Math.sin((2 * (i + 1) * (j + 1) * Math.PI) / (2 * n + 1));
      }
    }
    return out;
  }
  if (k === 4) {
    const invSqrtN = 1 / Math.sqrt(n);
    for (let j = 0; j < n; j++) out[0][j] = invSqrtN;
    for (let i = 1; i < n; i++) {
      const m = n - i;
      const denom = Math.sqrt(m * (m + 1));
      out[i][i - 1] = -m / denom;
      for (let j = i; j < n; j++) out[i][j] = 1 / denom;
    }
    return out;
  }
  if (k === 5) {
    const invSqrtN = 1 / Math.sqrt(n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const angle = (2 * Math.PI * i * j) / n;
        out[i][j] = (Math.cos(angle) + Math.sin(angle)) * invSqrtN;
      }
    }
    return out;
  }
  if (k === 6) {
    const scale = Math.sqrt(2 / n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        out[i][j] = scale * Math.cos(((i + 0.5) * (j + 0.5) * Math.PI) / n);
      }
    }
    return out;
  }
  if (k === -1) {
    const s0 = 1 / Math.sqrt(n);
    const s = Math.sqrt(2 / n);
    for (let j = 0; j < n; j++) out[0][j] = s0;
    for (let i = 1; i < n; i++) {
      for (let j = 0; j < n; j++) {
        out[i][j] = s * Math.cos((i * (j + 0.5) * Math.PI) / n);
      }
    }
    return out;
  }
  // k === -2: orthogonal DST-II
  const s = Math.sqrt(2 / n);
  const sLast = 1 / Math.sqrt(n);
  for (let i = 0; i < n; i++) {
    const scale = i === n - 1 ? sLast : s;
    for (let j = 0; j < n; j++) {
      out[i][j] = scale * Math.sin(((i + 1) * (j + 0.5) * Math.PI) / n);
    }
  }
  return out;
}

/** `gallery('parter', n)`: Cauchy–Toeplitz matrix `A[i][j] = 1 / (i - j + 0.5)`. */
function galleryParter(nArg: unknown): number[][] {
  const n = requireNonNegInt("gallery('parter')", 'n', nArg);
  assertMatrixElements("gallery('parter')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = 1 / (i - j + 0.5);
    }
  }
  return out;
}

/** `gallery('pei', n, alpha=1)`: Symmetric `alpha·I + ones(n, n)`. */
function galleryPei(nArg: unknown, alphaArg: unknown = 1): number[][] {
  const n = requireNonNegInt("gallery('pei')", 'n', nArg);
  const alpha = requireFiniteNumber("gallery('pei')", 'alpha', alphaArg);
  assertMatrixElements("gallery('pei')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = i === j ? alpha + 1 : 1;
    }
  }
  return out;
}

/** `gallery('poisson', n)`: `n² × n²` block tridiagonal 2-D discrete Poisson matrix. */
function galleryPoisson(nArg: unknown): number[][] {
  const n = requireNonNegInt("gallery('poisson')", 'n', nArg);
  const N = n * n;
  assertMatrixElements("gallery('poisson')", N, N);
  if (n === 0) return [];
  const out = zeros2D(N, N);
  for (let by = 0; by < n; by++) {
    for (let bx = 0; bx < n; bx++) {
      const idx = by * n + bx;
      out[idx][idx] = 4;
      if (bx > 0) out[idx][idx - 1] = -1;
      if (bx + 1 < n) out[idx][idx + 1] = -1;
      if (by > 0) out[idx][idx - n] = -1;
      if (by + 1 < n) out[idx][idx + n] = -1;
    }
  }
  return out;
}

/** `gallery('prolate', n, w=0.25)`: Symmetric Toeplitz prolate matrix. */
function galleryProlate(nArg: unknown, wArg: unknown = 0.25): number[][] {
  const n = requireNonNegInt("gallery('prolate')", 'n', nArg);
  const w = requireFiniteNumber("gallery('prolate')", 'w', wArg);
  assertMatrixElements("gallery('prolate')", n, n);
  if (n === 0) return [];
  const a = new Array<number>(n);
  a[0] = 2 * w;
  for (let k = 1; k < n; k++) {
    a[k] = Math.sin(2 * Math.PI * w * k) / (Math.PI * k);
  }
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = a[Math.abs(i - j)];
    }
  }
  return out;
}

/** `gallery('randhess', x)`: Orthogonal upper Hessenberg matrix from Givens rotations. */
function galleryRandhess(xArg: unknown): number[][] {
  let angles: number[];
  if (typeof xArg === 'number') {
    const n = assertPosInt("gallery('randhess')", 'n', xArg);
    const rng = mulberry32(0x1705aedd ^ (n * 97));
    angles = Array.from({ length: n }, (_, i) =>
      i < n - 1 ? rng() * 2 * Math.PI : rng() < 0.5 ? -1 : 1
    );
  } else {
    angles = parseRealVector("gallery('randhess')", xArg, { requireFinite: true });
    if (angles.length < 1) {
      throw new RangeError("gallery('randhess'): angle vector x must be non-empty");
    }
  }
  const n = angles.length;
  assertMatrixElements("gallery('randhess')", n, n);
  const H = eye2D(n);
  H[n - 1][n - 1] = angles[n - 1] < 0 ? -1 : 1;

  // Apply Givens rotations G_k on rows (k, k+1) from k = n-2 down to 0 so result is upper Hessenberg.
  for (let k = n - 2; k >= 0; k--) {
    const c = Math.cos(angles[k]);
    const s = Math.sin(angles[k]);
    for (let j = k; j < n; j++) {
      const a = H[k][j];
      const b = H[k + 1][j];
      H[k][j] = c * a + s * b;
      H[k + 1][j] = -s * a + c * b;
    }
  }
  return H;
}

/** `gallery('redheff', n)`: Redheffer 0-1 matrix (`det = Mertens(n)`). */
function galleryRedheff(nArg: unknown): number[][] {
  const n = requireNonNegInt("gallery('redheff')", 'n', nArg);
  assertMatrixElements("gallery('redheff')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (j === 0 || (j + 1) % (i + 1) === 0) {
        out[i][j] = 1;
      }
    }
  }
  return out;
}

/** `gallery('riemann', n)`: Matrix associated with the Riemann hypothesis. */
function galleryRiemann(nArg: unknown): number[][] {
  const n = requireNonNegInt("gallery('riemann')", 'n', nArg);
  assertMatrixElements("gallery('riemann')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    const ii = i + 2;
    for (let j = 0; j < n; j++) {
      const jj = j + 2;
      out[i][j] = jj % ii === 0 ? ii - 1 : -1;
    }
  }
  return out;
}

/** `gallery('ris', n)`: Symmetric Hankel matrix `A[i][j] = 0.5 / (n - i - j - 0.5)`. */
function galleryRis(nArg: unknown): number[][] {
  const n = requireNonNegInt("gallery('ris')", 'n', nArg);
  assertMatrixElements("gallery('ris')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = 0.5 / (n - i - j - 0.5);
    }
  }
  return out;
}

/** `gallery('smoke', n, k=0)`: Complex matrix with smoke-ring pseudospectrum. */
function gallerySmoke(nArg: unknown, kArg: unknown = 0): Complex[][] {
  const n = requireNonNegInt("gallery('smoke')", 'n', nArg);
  const k = assertFiniteInt("gallery('smoke')", 'k', kArg);
  if (k !== 0 && k !== 1) {
    throw new RangeError(`gallery('smoke'): k must be 0 or 1, got ${k}`);
  }
  assertMatrixElements("gallery('smoke')", n, n);
  const out: Complex[][] = Array.from({ length: n }, () =>
    Array.from({ length: n }, () => new Complex(0, 0))
  );
  for (let i = 0; i < n; i++) {
    const angle = (2 * Math.PI * (i + 1)) / n;
    out[i][i] = new Complex(Math.cos(angle), Math.sin(angle));
    if (i + 1 < n) {
      out[i][i + 1] = new Complex(1, 0);
    }
  }
  if (k === 0 && n > 1) {
    out[n - 1][0] = new Complex(1, 0);
  } else if (k === 0 && n === 1) {
    out[0][0] = new Complex(2, 0);
  }
  return out;
}

/** `gallery('toeppd', n, m=n, w?, theta?)`: Symmetric positive semidefinite Toeplitz matrix. */
function galleryToeppd(
  nArg: unknown,
  mArg?: unknown,
  wArg?: unknown,
  thetaArg?: unknown
): number[][] {
  const n = requireNonNegInt("gallery('toeppd')", 'n', nArg);
  const m = mArg === undefined ? n : requireNonNegInt("gallery('toeppd')", 'm', mArg);
  assertMatrixElements("gallery('toeppd')", n, n);

  const rng = mulberry32(0x170570e9 ^ (n * 53 + m * 17));
  const w =
    wArg === undefined
      ? Array.from({ length: m }, () => rng())
      : parseRealVector("gallery('toeppd')", wArg, { requireFinite: true });
  const theta =
    thetaArg === undefined
      ? Array.from({ length: m }, () => rng())
      : parseRealVector("gallery('toeppd')", thetaArg, { requireFinite: true });

  if (w.length !== m || theta.length !== m) {
    throw new RangeError(
      `gallery('toeppd'): w (length ${w.length}) and theta (length ${theta.length}) must both have length m = ${m}`
    );
  }

  const out = zeros2D(n, n);
  for (let k = 0; k < m; k++) {
    const wk = w[k];
    const th = 2 * Math.PI * theta[k];
    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        const contrib = wk * Math.cos(th * (i - j));
        out[i][j] += contrib;
        if (i !== j) out[j][i] += contrib;
      }
    }
  }
  return out;
}

/** `gallery('toeppen', n, a=1, b=-10, c=0, d=10, e=1)`: Pentadiagonal Toeplitz matrix. */
function galleryToeppen(
  nArg: unknown,
  aArg: unknown = 1,
  bArg: unknown = -10,
  cArg: unknown = 0,
  dArg: unknown = 10,
  eArg: unknown = 1
): number[][] {
  const n = requireNonNegInt("gallery('toeppen')", 'n', nArg);
  const a = requireFiniteNumber("gallery('toeppen')", 'a', aArg);
  const b = requireFiniteNumber("gallery('toeppen')", 'b', bArg);
  const c = requireFiniteNumber("gallery('toeppen')", 'c', cArg);
  const d = requireFiniteNumber("gallery('toeppen')", 'd', dArg);
  const e = requireFiniteNumber("gallery('toeppen')", 'e', eArg);
  assertMatrixElements("gallery('toeppen')", n, n);

  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    out[i][i] = c;
    if (i >= 1) out[i][i - 1] = b;
    if (i >= 2) out[i][i - 2] = a;
    if (i + 1 < n) out[i][i + 1] = d;
    if (i + 2 < n) out[i][i + 2] = e;
  }
  return out;
}

/** `gallery('tridiag', n, c=-1, d=2, e=-1)` or `gallery('tridiag', c, d, e)`. */
function galleryTridiag(arg1: unknown, arg2?: unknown, arg3?: unknown, arg4?: unknown): number[][] {
  if (typeof arg1 === 'number') {
    const n = requireNonNegInt("gallery('tridiag')", 'n', arg1);
    const c = arg2 === undefined ? -1 : requireFiniteNumber("gallery('tridiag')", 'c', arg2);
    const d = arg3 === undefined ? 2 : requireFiniteNumber("gallery('tridiag')", 'd', arg3);
    const e = arg4 === undefined ? -1 : requireFiniteNumber("gallery('tridiag')", 'e', arg4);
    assertMatrixElements("gallery('tridiag')", n, n);
    const out = zeros2D(n, n);
    for (let i = 0; i < n; i++) {
      out[i][i] = d;
      if (i > 0) out[i][i - 1] = c;
      if (i + 1 < n) out[i][i + 1] = e;
    }
    return out;
  }
  const c = parseRealVector("gallery('tridiag')", arg1, { requireFinite: true });
  const d = parseRealVector("gallery('tridiag')", arg2, { requireFinite: true });
  const e = parseRealVector("gallery('tridiag')", arg3, { requireFinite: true });
  const n = d.length;
  if (c.length !== Math.max(0, n - 1) || e.length !== Math.max(0, n - 1)) {
    throw new RangeError(
      `gallery('tridiag'): sub/superdiagonals must have length ${Math.max(0, n - 1)}, got ${c.length} and ${e.length}`
    );
  }
  assertMatrixElements("gallery('tridiag')", n, n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    out[i][i] = d[i];
    if (i > 0) out[i][i - 1] = c[i - 1];
    if (i + 1 < n) out[i][i + 1] = e[i];
  }
  return out;
}

/** `gallery('triw', n | [m, n], alpha=-1, k=n-1)`: Upper triangular matrix with `1`s on diag and `alpha` above. */
function galleryTriw(dimsArg: unknown, alphaArg: unknown = -1, kArg?: unknown): number[][] {
  const [m, n] = parseMatrixShapeArg("gallery('triw')", dimsArg);
  const alpha = requireFiniteNumber("gallery('triw')", 'alpha', alphaArg);
  const k =
    kArg === undefined ? Math.max(0, n - 1) : requireNonNegInt("gallery('triw')", 'k', kArg);
  assertMatrixElements("gallery('triw')", m, n);
  const out = zeros2D(m, n);
  for (let i = 0; i < m; i++) {
    if (i < n) out[i][i] = 1;
    const jMax = Math.min(n - 1, i + k);
    for (let j = i + 1; j <= jMax; j++) {
      out[i][j] = alpha;
    }
  }
  return out;
}

/** Tim Davis / Higham 8×8 Q8 finite-element consistent mass matrix (scaled by 45). */
const WATHEN_E1: readonly (readonly number[])[] = [
  [6, -6, 2, -8],
  [-6, 32, -6, 20],
  [2, -6, 6, -6],
  [-8, 20, -6, 32],
];

const WATHEN_E2: readonly (readonly number[])[] = [
  [3, -8, 2, -6],
  [-8, 16, -8, 20],
  [2, -8, 3, -8],
  [-6, 20, -8, 16],
];

/** `gallery('wathen', nx, ny, k=0)`: Finite-element consistent mass matrix of order `3·nx·ny + 2·nx + 2·ny + 1`. */
function galleryWathen(nxArg: unknown, nyArg: unknown, kArg: unknown = 0): number[][] {
  const nx = assertPosInt("gallery('wathen')", 'nx', nxArg);
  const ny = assertPosInt("gallery('wathen')", 'ny', nyArg);
  const k = assertFiniteInt("gallery('wathen')", 'k', kArg);
  if (k !== 0 && k !== 1) {
    throw new RangeError(`gallery('wathen'): k must be 0 or 1, got ${k}`);
  }
  const N = 3 * nx * ny + 2 * nx + 2 * ny + 1;
  assertMatrixElements("gallery('wathen')", N, N);

  // Build 8×8 element matrix e = [e1, e2; e2^T, e1] / 45.
  const e = zeros2D(8, 8);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      e[r][c] = WATHEN_E1[r][c] / 45;
      e[r + 4][c + 4] = WATHEN_E1[r][c] / 45;
      e[r][c + 4] = WATHEN_E2[r][c] / 45;
      e[c + 4][r] = WATHEN_E2[r][c] / 45;
    }
  }

  const out = zeros2D(N, N);
  const rng = mulberry32(0x1705ba7e ^ (nx * 199 + ny * 37));
  const rowStride = 3 * nx + 2;

  for (let jj = 0; jj < ny; jj++) {
    const bottom = jj * rowStride;
    const mid = bottom + (2 * nx + 1);
    const top = mid + (nx + 1);
    for (let ii = 0; ii < nx; ii++) {
      const rho = 100 * (0.01 + 0.99 * rng());
      const nodes = [
        bottom + 2 * ii,
        bottom + 2 * ii + 1,
        bottom + 2 * ii + 2,
        mid + ii + 1,
        top + 2 * ii + 2,
        top + 2 * ii + 1,
        top + 2 * ii,
        mid + ii,
      ];
      for (let a = 0; a < 8; a++) {
        const na = nodes[a];
        const ea = e[a];
        const outRow = out[na];
        for (let b = 0; b < 8; b++) {
          outRow[nodes[b]] += rho * ea[b];
        }
      }
    }
  }

  if (k === 1) {
    // Diagonally preconditioned D^-1 * A (eigenvalues strictly in [0.25, 4.5]).
    for (let i = 0; i < N; i++) {
      const diag = out[i][i];
      const row = out[i];
      for (let j = 0; j < N; j++) {
        row[j] /= diag;
      }
    }
  }

  return out;
}

/** `gallery('wilk', n)`: Wilkinson's classic 3×3, 4×4, 5×5, or 21×21 test matrices. */
function galleryWilk(nArg: unknown): number[][] {
  const n = assertPosInt("gallery('wilk')", 'n', nArg);
  if (n === 3) {
    return [
      [1e-10, 0.9, -0.4],
      [0, 0.9, -0.4],
      [0, 0, 1e-10],
    ];
  }
  if (n === 4) {
    return [
      [0.9143e-4, 0, 0, 0],
      [0.8762, 0.7156e-4, 0, 0],
      [0.7943, 0.8143, 0.9504e-4, 0],
      [0.8017, 0.6123, 0.7165, 0.7123e-4],
    ];
  }
  if (n === 5) {
    const h = galleryHilb(5);
    return h.map((row) => row.map((v) => 1.8144 * v));
  }
  if (n === 21) {
    return wilkinson(21);
  }
  throw new RangeError(`gallery('wilk'): n must be 3, 4, 5, or 21, got ${n}`);
}

/**
 * Construct a named test matrix from the Higham / MATLAB `gallery` collection.
 *
 * Supports all 47 standard named MATLAB `gallery` families (case-insensitive):
 * `'cauchy'`, `'chebspec'`, `'chebvand'`, `'chow'`, `'clement'`, `'compan'`, `'condex'`,
 * `'cycol'`, `'dorr'`, `'dramadah'`, `'fiedler'`, `'forsythe'`, `'frank'`, `'gearmat'`,
 * `'grcar'`, `'hanowa'`, `'hilb'`, `'invhess'`, `'invol'`, `'ipjfact'`, `'jordbloc'`,
 * `'kahan'`, `'kms'`, `'krylov'`, `'lauchli'`, `'lehmer'`, `'lesp'`, `'lotkin'`,
 * `'minij'`, `'moler'`, `'neumann'`, `'orthog'`, `'parter'`, `'pei'`, `'poisson'`,
 * `'prolate'`, `'randhess'`, `'redheff'`, `'riemann'`, `'ris'`, `'smoke'`, `'toeppd'`,
 * `'toeppen'`, `'tridiag'`, `'triw'`, `'wathen'`, `'wilk'`, as well as the classic
 * numeric shortcuts `gallery(3)` and `gallery(5)`.
 *
 * @param name - Gallery matrix name (string) or numeric shortcut (`3` or `5`).
 * @param args - Family-specific matrix parameters.
 * @returns The constructed test matrix (`number[][]`, or `Complex[][]` for `'smoke'` and `'orthog'` with `k = 3`).
 */
export function gallery(
  name: GalleryName | 3 | 5 | string,
  ...args: unknown[]
): number[][] | Complex[][] {
  if (typeof name === 'number') {
    const id = assertFiniteInt('gallery', 'name', name);
    if (id === 3) return gallery3();
    if (id === 5) return gallery5();
    throw new RangeError(`gallery: numeric shortcut must be 3 or 5, got ${id}`);
  }
  if (typeof name !== 'string') {
    throw new TypeError(`gallery: name must be a string or 3 | 5, got ${typeNameOf(name)}`);
  }

  switch (name.toLowerCase()) {
    case 'cauchy':
      return galleryCauchy(args[0], args[1]);
    case 'chebspec':
      return galleryChebspec(args[0], args[1]);
    case 'chebvand':
      return galleryChebvand(args[0], args[1]);
    case 'chow':
      return galleryChow(args[0], args[1], args[2]);
    case 'clement':
      return galleryClement(args[0], args[1]);
    case 'compan':
      return galleryCompan(args[0]);
    case 'condex':
      return galleryCondex(args[0], args[1], args[2]);
    case 'cycol':
      return galleryCycol(args[0], args[1]);
    case 'dorr':
      return galleryDorr(args[0], args[1]);
    case 'dramadah':
      return galleryDramadah(args[0], args[1]);
    case 'fiedler':
      return galleryFiedler(args[0]);
    case 'forsythe':
      return galleryForsythe(args[0], args[1], args[2]);
    case 'frank':
      return galleryFrank(args[0], args[1]);
    case 'gearmat':
      return galleryGearmat(args[0], args[1], args[2]);
    case 'grcar':
      return galleryGrcar(args[0], args[1]);
    case 'hanowa':
      return galleryHanowa(args[0], args[1]);
    case 'hilb':
      return galleryHilb(args[0]);
    case 'invhess':
      return galleryInvhess(args[0], args[1]);
    case 'invol':
      return galleryInvol(args[0]);
    case 'ipjfact':
      return galleryIpjfact(args[0], args[1]);
    case 'jordbloc':
      return galleryJordbloc(args[0], args[1]);
    case 'kahan':
      return galleryKahan(args[0], args[1], args[2]);
    case 'kms':
      return galleryKms(args[0], args[1]);
    case 'krylov':
      return galleryKrylov(args[0], args[1], args[2]);
    case 'lauchli':
      return galleryLauchli(args[0], args[1]);
    case 'lehmer':
      return galleryLehmer(args[0]);
    case 'lesp':
      return galleryLesp(args[0]);
    case 'lotkin':
      return galleryLotkin(args[0]);
    case 'minij':
      return galleryMinij(args[0]);
    case 'moler':
      return galleryMoler(args[0], args[1]);
    case 'neumann':
      return galleryNeumann(args[0]);
    case 'orthog':
      return galleryOrthog(args[0], args[1]);
    case 'parter':
      return galleryParter(args[0]);
    case 'pei':
      return galleryPei(args[0], args[1]);
    case 'poisson':
      return galleryPoisson(args[0]);
    case 'prolate':
      return galleryProlate(args[0], args[1]);
    case 'randhess':
      return galleryRandhess(args[0]);
    case 'redheff':
      return galleryRedheff(args[0]);
    case 'riemann':
      return galleryRiemann(args[0]);
    case 'ris':
      return galleryRis(args[0]);
    case 'smoke':
      return gallerySmoke(args[0], args[1]);
    case 'toeppd':
      return galleryToeppd(args[0], args[1], args[2], args[3]);
    case 'toeppen':
      return galleryToeppen(args[0], args[1], args[2], args[3], args[4], args[5]);
    case 'tridiag':
      return galleryTridiag(args[0], args[1], args[2], args[3]);
    case 'triw':
      return galleryTriw(args[0], args[1], args[2]);
    case 'wathen':
      return galleryWathen(args[0], args[1], args[2]);
    case 'wilk':
      return galleryWilk(args[0]);
    default:
      throw new RangeError(`gallery: unknown matrix name '${name}'`);
  }
}
