/**
 * Distribution of the two-sided one-sample Kolmogorov-Smirnov statistic D_n.
 *
 * Computes P(D_n <= d) with the algorithms selected by Simard & L'Ecuyer (2011),
 * "Computing the Two-Sided Kolmogorov-Smirnov Distribution": the Durbin matrix
 * method (Marsaglia-Tsang-Wang scaling), the Pomeranz recursion, the Pelz-Good
 * asymptotic expansion, the Ruben-Gambino closed forms at the tails, and the
 * Birnbaum-Tingey one-sided formula (doubled) when d >= 1/2.
 *
 * @packageDocumentation
 */

const E128 = 128;
const EP128 = 2 ** 128;
const EM128 = 2 ** -128;
const SQRT2PI = Math.sqrt(2 * Math.PI);
const MIN_LOG = -708;
const STIRLING_COEFFS = [
  -0.029550653594771242, 0.00641025641025641, -0.0019175269175269176, 0.0008417508417508417,
  -0.0005952380952380952, 0.0007936507936507937, -0.002777777777777778, 0.08333333333333333,
];

function clip(p: number): number {
  return Math.min(1, Math.max(0, p));
}

function logNFactorialDivNPowN(n: number): number {
  const rn = 1 / n;
  let poly = 0;
  for (const c of STIRLING_COEFFS) poly = poly * (rn / n) + c;
  return Math.log(n) / 2 - n + Math.log(2 * Math.PI) / 2 + rn * poly;
}

type Mat = Float64Array<ArrayBuffer>; // row-major m x m

function matmul(a: Mat, b: Mat, m: number): Mat {
  const out = new Float64Array(m * m);
  for (let i = 0; i < m; i++) {
    for (let k = 0; k < m; k++) {
      const aik = a[i * m + k];
      if (aik === 0) continue;
      for (let j = 0; j < m; j++) out[i * m + j] += aik * b[k * m + j];
    }
  }
  return out;
}

/** Durbin matrix method with Marsaglia-Tsang-Wang scaling. Returns the CDF. */
export function kolmognDMTW(n: number, d: number): number {
  if (d >= 1) return 1;
  const nd = n * d;
  if (nd <= 0.5) return 0;
  const k = Math.ceil(nd);
  const h = k - nd;
  const m = 2 * k - 1;

  const v = new Float64Array(m);
  const w = new Float64Array(m);
  let fac = 1;
  for (let j = 1; j <= m; j++) {
    w[j - 1] = fac;
    fac /= j;
    v[j - 1] = (1 - h ** j) * fac;
  }
  const tt = Math.max(2 * h - 1, 0) ** m - 2 * h ** m;
  v[m - 1] = (1 + tt) * fac;

  const H0 = new Float64Array(m * m);
  for (let i = 1; i < m; i++) {
    for (let r = i - 1; r < m; r++) H0[r * m + i] = w[r - (i - 1)];
  }
  for (let r = 0; r < m; r++) H0[r * m] = v[r];
  for (let c = 0; c < m; c++) H0[(m - 1) * m + c] = v[m - 1 - c];

  let H = H0;
  let Hpwr: Mat = new Float64Array(m * m);
  for (let i = 0; i < m; i++) Hpwr[i * m + i] = 1;
  let nn = n;
  let expnt = 0;
  let Hexpnt = 0;
  while (nn > 0) {
    if (nn % 2 === 1) {
      Hpwr = matmul(Hpwr, H, m);
      expnt += Hexpnt;
    }
    H = matmul(H, H, m);
    Hexpnt *= 2;
    if (Math.abs(H[(k - 1) * m + (k - 1)]) > EP128) {
      for (let i = 0; i < H.length; i++) H[i] /= EP128;
      Hexpnt += E128;
    }
    nn = Math.floor(nn / 2);
  }

  let p = Hpwr[(k - 1) * m + (k - 1)];
  for (let i = 1; i <= n; i++) {
    p = (i * p) / n;
    if (Math.abs(p) < EM128) {
      p *= EP128;
      expnt -= E128;
    }
  }
  if (expnt !== 0) p = p * 2 ** expnt;
  return clip(p);
}

function pomeranzJ1J2(
  i: number,
  n: number,
  ll: number,
  ceilf: number,
  roundf: number
): [number, number] {
  let j1: number;
  let j2: number;
  if (i === 0) {
    j1 = -ll - ceilf - 1;
    j2 = ll + ceilf - 1;
  } else {
    const ip1div2 = Math.floor((i + 1) / 2);
    const ip1mod2 = (i + 1) % 2;
    if (ip1mod2 === 0) {
      if (ip1div2 === n + 1) {
        j1 = n - ll - ceilf - 1;
        j2 = n + ll + ceilf - 1;
      } else {
        j1 = ip1div2 - 1 - ll - roundf - 1;
        j2 = ip1div2 + ll - 1 + ceilf - 1;
      }
    } else {
      j1 = ip1div2 - 1 - ll - 1;
      j2 = ip1div2 + ll + roundf - 1;
    }
  }
  return [Math.max(j1 + 2, 0), Math.min(j2, n)];
}

/** Pomeranz recursion. Returns the CDF. */
function kolmognPomeranz(n: number, x: number): number {
  const t = n * x;
  const ll = Math.floor(t);
  const f = t - ll;
  const g = Math.min(f, 1 - f);
  const ceilf = f > 0 ? 1 : 0;
  const roundf = f > 0.5 ? 1 : 0;
  const npwrs = 2 * (ll + 1);
  const gpower = new Float64Array(npwrs);
  const twogpower = new Float64Array(npwrs);
  const onem2gpower = new Float64Array(npwrs);
  gpower[0] = 1;
  twogpower[0] = 1;
  onem2gpower[0] = 1;
  let expnt = 0;
  for (let mm = 1; mm < npwrs; mm++) {
    gpower[mm] = (gpower[mm - 1] * (g / n)) / mm;
    twogpower[mm] = (twogpower[mm - 1] * ((2 * g) / n)) / mm;
    onem2gpower[mm] = (onem2gpower[mm - 1] * ((1 - 2 * g) / n)) / mm;
  }

  let V0: Float64Array = new Float64Array(npwrs);
  let V1: Float64Array = new Float64Array(npwrs);
  V1[0] = 1;
  let V0s = 0;
  let V1s = 0;

  let [j1, j2] = pomeranzJ1J2(0, n, ll, ceilf, roundf);
  for (let i = 1; i <= 2 * n + 1; i++) {
    const k1 = j1;
    [V0, V1] = [V1, V0];
    [V0s, V1s] = [V1s, V0s];
    V1.fill(0);
    [j1, j2] = pomeranzJ1J2(i, n, ll, ceilf, roundf);
    const pwrs = i === 1 || i === 2 * n + 1 ? gpower : i % 2 ? twogpower : onem2gpower;
    const ln2 = j2 - k1 + 1;
    if (ln2 > 0) {
      const convLen = j2 - j1 + 1;
      const convStart = j1 - k1;
      let maxV = 0;
      for (let c = 0; c < convLen; c++) {
        const idx = convStart + c; // index into the convolution
        let s = 0;
        for (let q = 0; q < ln2; q++) {
          const vi = k1 - V0s + q;
          const pi = idx - q;
          if (pi < 0 || pi >= ln2) continue;
          if (vi < 0 || vi >= V0.length) continue;
          s += V0[vi] * pwrs[pi];
        }
        V1[c] = s;
        if (s > maxV) maxV = s;
      }
      if (maxV > 0 && maxV < EM128) {
        for (let c = 0; c < V1.length; c++) V1[c] *= EP128;
        expnt -= E128;
      }
      V1s = V0s + j1 - k1;
    }
  }

  let ans = n - V1s >= 0 && n - V1s < V1.length ? V1[n - V1s] : 0;
  for (let mm = 1; mm <= n; mm++) {
    if (Math.abs(ans) > EP128) {
      ans *= EM128;
      expnt += E128;
    }
    ans *= mm;
  }
  if (expnt !== 0) ans = ans * 2 ** expnt;
  return clip(ans);
}

/** Pelz-Good asymptotic expansion. Returns the CDF (or SF when cdf is false). */
function kolmognPelzGood(n: number, x: number, cdf: boolean): number {
  if (x <= 0) return cdf ? 0 : 1;
  if (x >= 1) return cdf ? 1 : 0;
  const z = Math.sqrt(n) * x;
  const z2 = z * z;
  const z3 = z2 * z;
  const z4 = z2 * z2;
  const z6 = z4 * z2;
  const z8 = z4 * z4;
  const pi = Math.PI;
  const pi2 = pi * pi;
  const pi4 = pi2 * pi2;
  const pi6 = pi4 * pi2;

  const qlog = -pi2 / 8 / z2;
  if (qlog < MIN_LOG) return cdf ? 0 : 1;
  const q = Math.exp(qlog);

  const k1a = -z2;
  const k1b = pi2 / 4;
  const k2a = 6 * z6 + 2 * z4;
  const k2b = ((2 * z4 - 5 * z2) * pi2) / 4;
  const k2c = (pi4 * (1 - 2 * z2)) / 16;
  const k3d = (pi6 * (5 - 30 * z2)) / 64;
  const k3c = (pi4 * (-60 * z2 + 212 * z4)) / 16;
  const k3b = (pi2 * (135 * z4 - 96 * z6)) / 4;
  const k3a = -30 * z6 - 90 * z8;

  const K = [0, 0, 0, 0];
  const maxk = Math.ceil((16 * z) / pi);
  for (let k = maxk; k >= 1; k--) {
    const mm = 2 * k - 1;
    const m2 = mm * mm;
    const m4 = m2 * m2;
    const m6 = m4 * m2;
    const qp = q ** (8 * k);
    const coeffs = [
      1,
      k1a + k1b * m2,
      k2a + k2b * m2 + k2c * m4,
      k3a + k3b * m2 + k3c * m4 + k3d * m6,
    ];
    for (let c = 0; c < 4; c++) K[c] = K[c] * qp + coeffs[c];
  }
  const divisors = [z, 6 * z4, 72 * z ** 7, 6480 * z ** 10];
  for (let c = 0; c < 4; c++) K[c] = (K[c] * q * SQRT2PI) / divisors[c];

  const q2 = Math.exp(-pi2 / 2 / z2);
  let k2extra = 0;
  let k3extra = 0;
  const sqrt3z = Math.sqrt(3) * z;
  for (let k = maxk; k >= 1; k--) {
    const ks2 = k * k;
    const qpw = q2 ** ks2;
    k2extra += ks2 * qpw;
    const kpi = pi * k;
    k3extra += (sqrt3z + kpi) * (sqrt3z - kpi) * ks2 * qpw;
  }
  K[2] += (k2extra * pi2 * SQRT2PI) / (-36 * z3);
  K[3] += (k3extra * pi2 * SQRT2PI) / (216 * z6);
  let sum = 0;
  for (let c = 0; c < 4; c++) {
    let term = K[c] / n ** (c / 2);
    if (!cdf) term = -term;
    if (!cdf && c === 0) term += 1;
    sum += term;
  }
  return sum;
}

/** One-sided Kolmogorov survival P(D_n^+ >= x), Birnbaum-Tingey. */
export function smirnovSurvival(n: number, x: number): number {
  if (x <= 0) return 1;
  if (x >= 1) return 0;
  const jmax = Math.floor(n * (1 - x));
  let logBinom = 0; // log C(n, j)
  let sum = 0;
  for (let j = 0; j <= jmax; j++) {
    if (j > 0) logBinom += Math.log(n - j + 1) - Math.log(j);
    const a = x + j / n;
    const b = 1 - x - j / n;
    const logTerm =
      logBinom +
      (j === 0 ? 0 : (j - 1) * Math.log(a)) +
      (n - j > 0 ? (n - j) * Math.log(b) : 0) +
      (j === 0 ? Math.log(a === 0 ? 1 : 1) : 0);
    // term = C(n,j) * a^(j-1) * b^(n-j); multiplied by x below
    let t: number;
    if (j === 0) {
      t = Math.exp(logBinom + (n > 0 && b > 0 ? n * Math.log(b) : n === 0 ? 0 : -Infinity)) / a;
    } else {
      t = Math.exp(logTerm);
    }
    if (Number.isFinite(t)) sum += t;
  }
  return clip(x * sum);
}

/**
 * CDF of the two-sided Kolmogorov-Smirnov statistic: P(D_n <= x).
 * @param n Sample size (positive integer)
 * @param x Statistic value
 */
export function kolmogorovCdf(n: number, x: number): number {
  if (x >= 1) return 1;
  if (x <= 0) return 0;
  const t = n * x;
  if (t <= 1) {
    if (t <= 0.5) return 0;
    let prob: number;
    if (n <= 140) {
      prob = 1;
      for (let i = 1; i <= n; i++) prob *= (i / n) * (2 * t - 1);
    } else {
      prob = Math.exp(logNFactorialDivNPowN(n) + n * Math.log(2 * t - 1));
    }
    return clip(prob);
  }
  if (t >= n - 1) return clip(1 - 2 * (1 - x) ** n);
  if (x >= 0.5) return clip(1 - 2 * smirnovSurvival(n, x));

  const nxs = t * x;
  if (n <= 140) {
    if (nxs <= 0.754693) return kolmognDMTW(n, x);
    if (nxs <= 4) return kolmognPomeranz(n, x);
    return clip(1 - 2 * smirnovSurvival(n, x));
  }
  let cdfprob: number;
  if (nxs >= 18) cdfprob = 1;
  else if (n <= 100000 && n * x ** 1.5 <= 1.4) cdfprob = kolmognDMTW(n, x);
  else cdfprob = kolmognPelzGood(n, x, true);
  return clip(cdfprob);
}

/**
 * Survival function of the two-sided Kolmogorov-Smirnov statistic: P(D_n > x).
 * This is the exact two-sided p-value used by `scipy.stats.ks_1samp`.
 * @param n Sample size (positive integer)
 * @param x Observed statistic
 */
export function kolmogorovSf(n: number, x: number): number {
  if (x >= 1) return 0;
  if (x <= 0) return 1;
  const t = n * x;
  if (t <= 1) {
    if (t <= 0.5) return 1;
    return clip(1 - kolmogorovCdf(n, x));
  }
  if (t >= n - 1) return clip(2 * (1 - x) ** n);
  if (x >= 0.5) return clip(2 * smirnovSurvival(n, x));
  const nxs = t * x;
  if (n <= 140) {
    if (nxs <= 0.754693) return clip(1 - kolmognDMTW(n, x));
    if (nxs <= 4) return clip(1 - kolmognPomeranz(n, x));
    return clip(2 * smirnovSurvival(n, x));
  }
  if (nxs >= 370) return 0;
  if (nxs >= 2.2) return clip(2 * smirnovSurvival(n, x));
  if (nxs >= 18) return 0;
  let cdfprob: number;
  if (n <= 100000 && n * x ** 1.5 <= 1.4) cdfprob = kolmognDMTW(n, x);
  else cdfprob = kolmognPelzGood(n, x, true);
  return clip(1 - cdfprob);
}
