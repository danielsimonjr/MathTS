/**
 * Scaling and wavelet functions with a compact spectrum: Shannon and Meyer.
 *
 * @packageDocumentation
 */

/** `sin(πx) / (πx)`, exactly 0 at the other integers. */
export function exactSinc(x: number): number {
  if (x === 0) return 1;
  if (Number.isInteger(x)) return 0;
  return Math.sin(Math.PI * x) / (Math.PI * x);
}

/** Shannon wavelet: the ideal band filter on `[π, 2π]`, centred on 1/2. */
export function shannonWavelet(x: number): number {
  return exactSinc(x - 0.5) - 2 * exactSinc(2 * x - 1);
}

/** Nodes and weights of the 24-point Gauss-Legendre rule on `[-1, 1]`, by Newton's method. */
const GAUSS: readonly (readonly [node: number, weight: number])[] = Array.from(
  { length: 24 },
  (_, i) => {
    const n = 24;
    let x = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    let slope = 1;
    for (let step = 0; step < 100; step++) {
      let p0 = 1;
      let p1 = x;
      for (let k = 2; k <= n; k++) [p0, p1] = [p1, ((2 * k - 1) * x * p1 - (k - 1) * p0) / k];
      slope = (n * (x * p1 - p0)) / (x * x - 1);
      const dx = p1 / slope;
      x -= dx;
      if (Math.abs(dx) < 1e-16) break;
    }
    return [x, 2 / ((1 - x * x) * slope * slope)];
  }
);

/** Largest argument for which the Fourier integrals are evaluated. */
const MAX_ARGUMENT = 1e5;

function integral(g: (w: number) => number, a: number, b: number, x: number): number {
  if (Math.abs(x) > MAX_ARGUMENT) {
    throw new RangeError(`the Meyer functions are evaluated for |x| <= ${MAX_ARGUMENT} (got ${x})`);
  }
  // Each panel holds at most about one period of cos(w x).
  const panels = 4 + Math.ceil((Math.abs(x) * (b - a)) / (2 * Math.PI));
  const half = (b - a) / (2 * panels);
  let sum = 0;
  for (let p = 0; p < panels; p++) {
    const mid = a + (2 * p + 1) * half;
    for (const [node, weight] of GAUSS) {
      const w = mid + half * node;
      sum += weight * g(w) * Math.cos(w * x);
    }
  }
  return sum * half;
}

/** Transition polynomial: 0 at 0, 1 at 1, with `n` zero derivatives at both ends. */
function transition(n: number, x: number): number {
  let sum = 0;
  let term = 1;
  for (let k = 0; k <= n; k++) {
    sum += term;
    term *= ((n + 1 + k) * (1 - x)) / (k + 1);
  }
  return x ** (n + 1) * sum;
}

/**
 * Meyer scaling function. Its spectrum is 1 up to `2π/3` and `cos(π/2 ν(3ω/(2π) - 1))` from there
 * to `4π/3`.
 */
export function meyerScaling(n: number, x: number): number {
  const [a, b] = [(2 * Math.PI) / 3, (4 * Math.PI) / 3];
  const flat = x === 0 ? a : Math.sin(a * x) / x;
  const edge = integral((w) => Math.cos((Math.PI / 2) * transition(n, w / a - 1)), a, b, x);
  return (flat + edge) / Math.PI;
}

/** Meyer wavelet, symmetric about 1/2. */
export function meyerWavelet(n: number, x: number): number {
  const a = (2 * Math.PI) / 3;
  const u = x - 0.5;
  const rise = integral((w) => Math.sin((Math.PI / 2) * transition(n, w / a - 1)), a, 2 * a, u);
  const fall = integral(
    (w) => Math.cos((Math.PI / 2) * transition(n, w / (2 * a) - 1)),
    2 * a,
    4 * a,
    u
  );
  return -(rise + fall) / Math.PI;
}
