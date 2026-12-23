/**
 * Library models of `fittype`: values with exact first and second derivatives,
 * antiderivatives where they are elementary, and starting points.
 *
 * @internal
 */

import { solveDesign, sumSquares } from './fit-kernel.js';

/** Value and the first two derivatives with respect to `x`. @internal */
export type Jet = readonly [number, number, number];

const constant = (v: number): Jet => [v, 0, 0];
const plus = (a: Jet, b: Jet): Jet => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const times = (a: Jet, b: Jet): Jet => [
  a[0] * b[0],
  a[1] * b[0] + a[0] * b[1],
  a[2] * b[0] + 2 * a[1] * b[1] + a[0] * b[2],
];
/** Chain rule for `g(a)` from the value and the derivatives of `g` at `a[0]`. */
const chain = (a: Jet, g: number, g1: number, g2: number): Jet => [
  g,
  g1 * a[1],
  g2 * a[1] ** 2 + g1 * a[2],
];
const exponential = (a: Jet): Jet => {
  const e = Math.exp(a[0]);
  return chain(a, e, e, e);
};
const linear = (x: number, slope: number, offset: number): Jet => [slope * x + offset, slope, 0];
const power = (x: number, b: number): Jet => [
  x ** b,
  b === 0 ? 0 : b * x ** (b - 1),
  b === 0 || b === 1 ? 0 : b * (b - 1) * x ** (b - 2),
];

/** One-dimensional library model. @internal */
export interface LibraryModel {
  /** Category as in MATLAB `category`: the name of the family. */
  family: string;
  coefficients: string[];
  /** Formula for display. */
  formula: string;
  /** The model is linear in its coefficients. */
  linear: boolean;
  jet(c: readonly number[], x: number): Jet;
  /** Antiderivative, when it is elementary for all coefficients. */
  antiderivative?(c: readonly number[], x: number): number;
  /** Starting point from data. */
  start(x: readonly number[], y: readonly number[], w: readonly number[]): number[];
}

const letters = 'abcdefghijklmnopqrstuvwxyz';

/** Weighted linear fit of a few basis columns; the sum of squares ranks trial shapes. */
function linearFit(
  columns: readonly (readonly number[])[],
  y: readonly number[],
  w: readonly number[]
): { c: number[]; rss: number } {
  const root = w.map(Math.sqrt);
  const design = y.map((_, i) => columns.map((col) => root[i] * col[i]));
  if (!design.every((row) => row.every(Number.isFinite))) return { c: [], rss: Infinity };
  const rhs = y.map((v, i) => root[i] * v);
  const { beta } = solveDesign(design, rhs);
  const rss = sumSquares(
    rhs.map((v, i) => v - design[i].reduce((acc, d, j) => acc + d * beta[j], 0))
  );
  return { c: beta, rss };
}

/** Best shape parameter on a grid, refined by golden-section search. @internal */
export function scanShape(
  grid: readonly number[],
  columns: (s: number) => number[][],
  y: readonly number[],
  w: readonly number[]
): { s: number; c: number[]; rss: number } {
  const at = (s: number): { s: number; c: number[]; rss: number } => ({
    s,
    ...linearFit(columns(s), y, w),
  });
  const trials = grid.map(at);
  let best = 0;
  trials.forEach((t, i) => {
    if (t.rss < trials[best].rss) best = i;
  });
  let winner = trials[best];
  let a = grid[Math.max(0, best - 1)];
  let b = grid[Math.min(grid.length - 1, best + 1)];
  const ratio = (Math.sqrt(5) - 1) / 2;
  let left = at(b - ratio * (b - a));
  let right = at(a + ratio * (b - a));
  for (let k = 0; k < 60; k++) {
    if (left.rss < right.rss) {
      b = right.s;
      right = left;
      left = at(b - ratio * (b - a));
    } else {
      a = left.s;
      left = right;
      right = at(a + ratio * (b - a));
    }
    for (const t of [left, right]) if (t.rss < winner.rss) winner = t;
  }
  return winner;
}

const span = (v: readonly number[]): number => {
  let lo = Infinity;
  let hi = -Infinity;
  for (const e of v) {
    lo = Math.min(lo, e);
    hi = Math.max(hi, e);
  }
  return hi > lo ? hi - lo : 1;
};

/** Logarithmic grid with both signs. @internal */
export function signedGrid(low: number, high: number, count: number): number[] {
  const up = Array.from({ length: count }, (_, i) => low * (high / low) ** (i / (count - 1)));
  return [...up.map((v) => -v).reverse(), ...up];
}

const ones = (x: readonly number[]): number[] => x.map(() => 1);

function polynomial(degree: number): LibraryModel {
  const names = Array.from({ length: degree + 1 }, (_, i) => `p${i + 1}`);
  const horner = (c: readonly number[], x: number): Jet =>
    c.reduce<Jet>((acc, v) => plus(times(acc, [x, 1, 0]), constant(v)), constant(0));
  return {
    family: 'polynomial',
    coefficients: names,
    formula: names
      .map((p, i) => {
        const power = degree - i;
        return power === 0 ? p : power === 1 ? `${p}*x` : `${p}*x^${power}`;
      })
      .join(' + '),
    linear: true,
    jet: horner,
    antiderivative: (c, x) => c.reduce((acc, v, i) => (acc + v / (degree + 1 - i)) * x, 0),
    start: () => names.map(() => 0),
  };
}

function exponentials(terms: number): LibraryModel {
  return {
    family: 'exponential',
    coefficients: [...letters.slice(0, 2 * terms)],
    formula: terms === 1 ? 'a*exp(b*x)' : 'a*exp(b*x) + c*exp(d*x)',
    linear: false,
    jet: (c, x) => {
      let sum = constant(0);
      for (let t = 0; t < terms; t++) {
        sum = plus(sum, times(constant(c[2 * t]), exponential(linear(x, c[2 * t + 1], 0))));
      }
      return sum;
    },
    antiderivative: (c, x) => {
      let sum = 0;
      for (let t = 0; t < terms; t++) {
        const [a, b] = [c[2 * t], c[2 * t + 1]];
        // expm1 keeps the antiderivative continuous for b -> 0.
        sum += b === 0 ? a * x : (a * Math.expm1(b * x)) / b;
      }
      return sum;
    },
    start: (x, y, w) => {
      const grid = signedGrid(0.02 / span(x), 60 / span(x), terms === 1 ? 40 : 22);
      const e = (b: number): number[] => {
        // Scaled by the largest value so that steep columns stay finite.
        const top = Math.max(...x.map((v) => b * v));
        return x.map((v) => Math.exp(b * v - top));
      };
      const unscale = (c: number, b: number): number =>
        c * Math.exp(-Math.max(...x.map((v) => b * v)));
      if (terms === 1) {
        const { s, c } = scanShape(grid, (b) => [e(b)], y, w);
        return [unscale(c[0], s), s];
      }
      let best = { rss: Infinity, b: grid[0], d: grid[1], c: [0, 0] };
      for (let i = 0; i < grid.length; i++) {
        for (let j = 0; j < i; j++) {
          const f = linearFit([e(grid[i]), e(grid[j])], y, w);
          if (f.rss < best.rss) best = { rss: f.rss, b: grid[i], d: grid[j], c: f.c };
        }
      }
      return [unscale(best.c[0], best.b), best.b, unscale(best.c[1], best.d), best.d];
    },
  };
}

function powerLaw(offset: boolean): LibraryModel {
  return {
    family: 'power',
    coefficients: offset ? ['a', 'b', 'c'] : ['a', 'b'],
    formula: offset ? 'a*x^b + c' : 'a*x^b',
    linear: false,
    jet: (c, x) => plus(times(constant(c[0]), power(x, c[1])), constant(offset ? c[2] : 0)),
    antiderivative: (c, x) =>
      c[0] * (c[1] === -1 ? Math.log(x) : x ** (c[1] + 1) / (c[1] + 1)) + (offset ? c[2] * x : 0),
    start: (x, y, w) => {
      if (x.some((v) => v < 0)) {
        throw new RangeError('fittype: a power model needs non-negative x data');
      }
      const columns = (b: number): number[][] => {
        const col = x.map((v) => v ** b);
        return offset ? [col, ones(x)] : [col];
      };
      const { s, c } = scanShape(signedGrid(0.05, 12, 30), columns, y, w);
      return offset ? [c[0], s, c[1]] : [c[0], s];
    },
  };
}

function gaussians(terms: number): LibraryModel {
  const index = Array.from({ length: terms }, (_, t) => t + 1);
  return {
    family: 'gaussian',
    coefficients: index.flatMap((t) => [`a${t}`, `b${t}`, `c${t}`]),
    formula: index.map((t) => `a${t}*exp(-((x-b${t})/c${t})^2)`).join(' + '),
    linear: false,
    jet: (c, x) => {
      let sum = constant(0);
      for (let t = 0; t < terms; t++) {
        const u = linear(x, 1 / c[3 * t + 2], -c[3 * t + 1] / c[3 * t + 2]);
        sum = plus(sum, times(constant(c[3 * t]), exponential(times(constant(-1), times(u, u)))));
      }
      return sum;
    },
    start: (x, y, w) => {
      // Peel the terms: highest rest value, then the best width for that centre.
      let rest = [...y];
      const out: number[] = [];
      for (let t = 0; t < terms; t++) {
        let top = 0;
        rest.forEach((v, i) => {
          if (Math.abs(v) > Math.abs(rest[top])) top = i;
        });
        const centre = x[top];
        const column = (c: number): number[] => x.map((v) => Math.exp(-(((v - centre) / c) ** 2)));
        const size = span(x);
        const grid = Array.from({ length: 24 }, (_, i) => size * 0.01 * 300 ** (i / 23));
        const { s, c } = scanShape(grid, (width) => [column(width)], rest, w);
        out.push(c[0], centre, s);
        const fitted = column(s);
        rest = rest.map((v, i) => v - c[0] * fitted[i]);
      }
      return out;
    },
  };
}

/** Best angular frequency of a sinusoid by linear least squares on a grid. @internal */
export function scanFrequency(
  x: readonly number[],
  y: readonly number[],
  w: readonly number[],
  harmonics: number,
  offset: boolean
): { s: number; c: number[]; rss: number } {
  const size = span(x);
  const columns = (f: number): number[][] => {
    const cols: number[][] = offset ? [ones(x)] : [];
    for (let k = 1; k <= harmonics; k++) {
      cols.push(
        x.map((v) => Math.cos(k * f * v)),
        x.map((v) => Math.sin(k * f * v))
      );
    }
    return cols;
  };
  const top = (Math.PI * (x.length - 1)) / size / harmonics;
  const step = 0.6 / size / harmonics;
  const count = Math.max(8, Math.min(4000, Math.ceil(top / step)));
  const grid = Array.from({ length: count }, (_, i) => (top * (i + 1)) / count);
  return scanShape(grid, columns, y, w);
}

function sines(terms: number): LibraryModel {
  const index = Array.from({ length: terms }, (_, t) => t + 1);
  return {
    family: 'sum of sine',
    coefficients: index.flatMap((t) => [`a${t}`, `b${t}`, `c${t}`]),
    formula: index.map((t) => `a${t}*sin(b${t}*x+c${t})`).join(' + '),
    linear: false,
    jet: (c, x) => {
      let sum = constant(0);
      for (let t = 0; t < terms; t++) {
        const u = linear(x, c[3 * t + 1], c[3 * t + 2]);
        const s = Math.sin(u[0]);
        sum = plus(sum, times(constant(c[3 * t]), chain(u, s, Math.cos(u[0]), -s)));
      }
      return sum;
    },
    antiderivative: (c, x) => {
      let sum = 0;
      for (let t = 0; t < terms; t++) {
        const [a, b, d] = c.slice(3 * t, 3 * t + 3);
        // -cos(b x + d) / b, shifted so that it is continuous for b -> 0.
        const half = (b * x) / 2;
        const sinc = half === 0 ? 1 : Math.sin(half) / half;
        sum += a * x * sinc * Math.sin(half + d);
      }
      return sum;
    },
    start: (x, y, w) => {
      let rest = [...y];
      const out: number[] = [];
      for (let t = 0; t < terms; t++) {
        const { s, c } = scanFrequency(x, rest, w, 1, false);
        out.push(Math.hypot(c[0], c[1]), s, Math.atan2(c[0], c[1]));
        rest = rest.map((v, i) => v - c[0] * Math.cos(s * x[i]) - c[1] * Math.sin(s * x[i]));
      }
      return out;
    },
  };
}

function fourier(terms: number): LibraryModel {
  const index = Array.from({ length: terms }, (_, t) => t + 1);
  return {
    family: 'fourier',
    coefficients: ['a0', ...index.flatMap((t) => [`a${t}`, `b${t}`]), 'w'],
    formula: ['a0', ...index.map((t) => `a${t}*cos(${t}*x*w) + b${t}*sin(${t}*x*w)`)].join(' + '),
    linear: false,
    jet: (c, x) => {
      const w = c[2 * terms + 1];
      let sum = constant(c[0]);
      for (let t = 1; t <= terms; t++) {
        const u = linear(x, t * w, 0);
        const [co, si] = [Math.cos(u[0]), Math.sin(u[0])];
        sum = plus(sum, times(constant(c[2 * t - 1]), chain(u, co, -si, -co)));
        sum = plus(sum, times(constant(c[2 * t]), chain(u, si, co, -si)));
      }
      return sum;
    },
    antiderivative: (c, x) => {
      const w = c[2 * terms + 1];
      let sum = c[0] * x;
      for (let t = 1; t <= terms; t++) {
        const half = (t * w * x) / 2;
        const sinc = half === 0 ? 1 : Math.sin(half) / half;
        sum += x * sinc * (c[2 * t - 1] * Math.cos(half) + c[2 * t] * Math.sin(half));
      }
      return sum;
    },
    start: (x, y, w) => {
      const { s, c } = scanFrequency(x, y, w, terms, true);
      return [...c, s];
    },
  };
}

/** Linearized rational fit `p(x) - y q(x) = 0`, reweighted by the last denominator. @internal */
export function rationalStart(
  x: readonly number[],
  y: readonly number[],
  w: readonly number[],
  numerator: number,
  denominator: number,
  constantTerm: boolean
): number[] {
  // Unknowns: p0..pm (ascending) and the denominator without its normalized coefficient.
  let den = x.map(() => 1);
  let best = { rss: Infinity, c: [] as number[] };
  for (let pass = 0; pass < 25; pass++) {
    const columns: number[][] = [];
    for (let k = 0; k <= numerator; k++) columns.push(x.map((v, i) => v ** k / den[i]));
    const powers = Array.from({ length: denominator }, (_, k) => (constantTerm ? k + 1 : k));
    for (const k of powers) columns.push(x.map((v, i) => (-y[i] * v ** k) / den[i]));
    const fixed = constantTerm ? 0 : denominator;
    const { c } = linearFit(
      columns,
      x.map((v, i) => (y[i] * v ** fixed) / den[i]),
      w
    );
    if (c.length === 0) break;
    const value = (v: number): [number, number] => [
      c.slice(0, numerator + 1).reduceRight((acc, e) => acc * v + e, 0),
      powers.reduce((acc, k, q) => acc + c[numerator + 1 + q] * v ** k, v ** fixed),
    ];
    const rss = x.reduce((acc, v, i) => {
      const [p, q] = value(v);
      return acc + w[i] * (p / q - y[i]) ** 2;
    }, 0);
    if (rss < best.rss) best = { rss, c };
    den = x.map((v) => value(v)[1]);
    if (den.some((v) => !Number.isFinite(v) || v === 0)) break;
  }
  return best.c;
}

function rational(m: number, n: number): LibraryModel {
  const p = Array.from({ length: m + 1 }, (_, i) => `p${i + 1}`);
  const q = Array.from({ length: n }, (_, i) => `q${i + 1}`);
  const term = (name: string, power: number): string =>
    [name, power === 0 ? '' : power === 1 ? 'x' : `x^${power}`].filter(Boolean).join('*');
  return {
    family: 'rational',
    coefficients: [...p, ...q],
    formula: `(${p.map((s, i) => term(s, m - i)).join(' + ')})/(${[
      n === 1 ? 'x' : `x^${n}`,
      ...q.map((s, i) => term(s, n - 1 - i)),
    ].join(' + ')})`,
    linear: false,
    jet: (c, x) => {
      const horner = (list: readonly number[]): Jet =>
        list.reduce<Jet>((acc, v) => plus(times(acc, [x, 1, 0]), constant(v)), constant(0));
      const den = horner([1, ...c.slice(m + 1)]);
      const inverse = chain(den, 1 / den[0], -1 / den[0] ** 2, 2 / den[0] ** 3);
      return times(horner(c.slice(0, m + 1)), inverse);
    },
    start: (x, y, w) => {
      const c = rationalStart(x, y, w, m, n, false);
      return [...c.slice(0, m + 1).reverse(), ...c.slice(m + 1).reverse()];
    },
  };
}

const weibull: LibraryModel = {
  family: 'weibull',
  coefficients: ['a', 'b'],
  formula: 'a*b*x^(b-1)*exp(-a*x^b)',
  linear: false,
  jet: (c, x) =>
    times(
      times(constant(c[0] * c[1]), power(x, c[1] - 1)),
      exponential(times(constant(-c[0]), power(x, c[1])))
    ),
  antiderivative: (c, x) => -Math.expm1(-c[0] * x ** c[1]),
  start: (x, y, w) => {
    if (x.some((v) => v <= 0)) throw new RangeError('fittype: weibull needs positive x data');
    let best = { rss: Infinity, c: [1, 1] };
    const size = Math.max(...x);
    for (let i = 0; i < 40; i++) {
      const b = 0.2 * 60 ** (i / 39);
      for (let j = 0; j < 40; j++) {
        const a = 1 / (size * 0.02 * 100 ** (j / 39)) ** b;
        const rss = x.reduce(
          (acc, v, k) => acc + w[k] * (a * b * v ** (b - 1) * Math.exp(-a * v ** b) - y[k]) ** 2,
          0
        );
        if (rss < best.rss) best = { rss, c: [a, b] };
      }
    }
    return best.c;
  },
};

/** Look up a one-dimensional library model by its MATLAB name. @internal */
export function libraryModel(name: string): LibraryModel | null {
  const match = /^(poly|exp|power|gauss|sin|fourier|rat|weibull)(\d*)$/.exec(name);
  if (match === null) return null;
  const [, family, digits] = match;
  const n = Number(digits);
  const within = (hi: number): boolean => digits.length === 1 && n >= 1 && n <= hi;
  if (family === 'poly' && within(9)) return polynomial(n);
  if (family === 'exp' && within(2)) return exponentials(n);
  if (family === 'power' && within(2)) return powerLaw(n === 2);
  if (family === 'gauss' && within(8)) return gaussians(n);
  if (family === 'sin' && within(8)) return sines(n);
  if (family === 'fourier' && within(8)) return fourier(n);
  if (family === 'weibull' && digits === '') return weibull;
  if (family === 'rat' && /^[0-5][1-5]$/.test(digits)) {
    return rational(Number(digits[0]), Number(digits[1]));
  }
  return null;
}

/** Exponents of the terms of the surface model `polyMN`, in the MATLAB order. @internal */
export function surfaceTerms(name: string): [number, number][] | null {
  const match = /^poly([0-5])([0-5])$/.exec(name);
  if (match === null) return null;
  const [m, n] = [Number(match[1]), Number(match[2])];
  const top = Math.max(m, n);
  if (top === 0) return null;
  const terms: [number, number][] = [];
  for (let total = 0; total <= top; total++) {
    for (let i = total; i >= 0; i--) if (i <= m && total - i <= n) terms.push([i, total - i]);
  }
  return terms;
}
