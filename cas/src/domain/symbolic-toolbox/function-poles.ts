/**
 * Complex poles of an expression with their orders and residues (Mathematica `FunctionPoles`).
 *
 * The syntax tree gives the candidates: the zeros of every denominator, the lattices of the
 * trigonometric and hyperbolic functions, and the poles of `gamma` and `zeta`. The Laurent
 * coefficients on small circles then decide whether a candidate is a pole, and of what order. So a
 * removable singularity (`sin(z)/z`), a branch point (`log(z)/z`) and an essential singularity
 * (`exp(1/z)`) are not in the result.
 *
 * @packageDocumentation
 */
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxMul,
  cxScale,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { polynomialGCD } from '../../../../functions/src/typed/algebra/polynomial-cas.js';
import { roots } from '../../../../functions/src/typed/polynomial/roots.js';
import { compileAtValue } from '../symbolic-core/helpers.js';
import {
  callName,
  constantValue,
  containsSymbol,
  operatorName,
  parseTree,
  polynomialCoefficients,
  type AstNode,
} from '../symbolic-core/syntax-tree.js';

/** A rectangle of the complex plane. */
export interface PoleRegion {
  /** Limits `[min, max]` of the real part. */
  re: readonly [number, number];
  /** Limits `[min, max]` of the imaginary part. */
  im: readonly [number, number];
}

/** Options of {@link functionPoles}. */
export interface FunctionPolesOptions {
  /**
   * The rectangle to search. Without it, the poles from polynomial denominators are all in the
   * result, and the others are searched in `[-10, 10] x [-10, 10]`.
   */
  region?: PoleRegion;
}

/** One pole of an expression. */
export interface FunctionPole {
  /** Position of the pole. */
  location: Complex;
  /** Order of the pole, `>= 1`. */
  order: number;
  /** Residue: the coefficient of `(z - location)^-1` in the Laurent series. */
  residue: Complex;
}

const NAME = 'functionPoles';
const DEFAULT_REGION: PoleRegion = { re: [-10, 10], im: [-10, 10] };
/** Largest number of candidates of one source. */
const MAX_CANDIDATES = 4096;
/** Points on a circle for the Laurent coefficients. */
const SAMPLES = 128;
/** A pole of a higher order is not told apart from an essential singularity. */
const MAX_ORDER = 40;

/** Functions without a pole at a finite point (some have branch points). */
const NO_POLES = /* @__PURE__ */ (() =>
  new Set(
    (
      'sin cos sind cosd sinh cosh exp expm1 erf erfc erfi sqrt cbrt nthRoot log log10 log2 ' +
      'log1p asin acos atan asinh acosh atanh acot asec acsc acoth asech acsch add subtract ' +
      'multiply unaryMinus unaryPlus square cube airyAi airyBi besselJ'
    ).split(' ')
  ))();

/** Functions with the poles of `1 / sin`, `1 / cos`, ... of the same argument. */
const RECIPROCAL_OF: Readonly<Record<string, string>> = {
  tan: 'cos',
  sec: 'cos',
  cot: 'sin',
  csc: 'sin',
  tand: 'cosd',
  secd: 'cosd',
  cotd: 'sind',
  cscd: 'sind',
  tanh: 'cosh',
  sech: 'cosh',
  coth: 'sinh',
  csch: 'sinh',
};

/** Zeros `offset + k period` of the periodic functions. */
const LATTICES: Readonly<Record<string, { offset: Cx; period: Cx }>> = {
  sin: { offset: { re: 0, im: 0 }, period: { re: Math.PI, im: 0 } },
  cos: { offset: { re: Math.PI / 2, im: 0 }, period: { re: Math.PI, im: 0 } },
  sind: { offset: { re: 0, im: 0 }, period: { re: 180, im: 0 } },
  cosd: { offset: { re: 90, im: 0 }, period: { re: 180, im: 0 } },
  sinh: { offset: { re: 0, im: 0 }, period: { re: 0, im: Math.PI } },
  cosh: { offset: { re: 0, im: Math.PI / 2 }, period: { re: 0, im: Math.PI } },
};

/** An analytic function on plain complex numbers. */
type Analytic = (z: Cx) => Cx;

/** Compile an expression; a value that is not a complex number is a RangeError. */
export function compileAnalytic(name: string, expr: string, varName: string): Analytic {
  const f = compileAtValue(expr, varName);
  return (z) => {
    let value: unknown;
    try {
      value = f(new Complex(z.re, z.im));
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new RangeError(
        `${name}: cannot evaluate "${expr}" for a complex ${varName}: ${reason}`
      );
    }
    if (typeof value === 'number') return { re: value, im: 0 };
    if (isComplex(value)) return { re: value.re, im: value.im };
    throw new RangeError(`${name}: "${expr}" has no complex value for a complex ${varName}`);
  };
}

function inside(z: Cx, { re, im }: PoleRegion, slack = 1e-12): boolean {
  const pad = slack * (1 + cxAbs(z));
  return z.re >= re[0] - pad && z.re <= re[1] + pad && z.im >= im[0] - pad && z.im <= im[1] + pad;
}

function unwrap(node: AstNode): AstNode {
  let current = node;
  while (current.type === 'ParenthesisNode' && current.content !== undefined) {
    current = current.content;
  }
  return current;
}

/** Zeros of a polynomial with ascending coefficients, each one once. */
function polynomialZeros(coefficients: readonly number[]): Cx[] {
  let p = [...coefficients];
  while (p.length > 0 && p[p.length - 1] === 0) p.pop();
  if (p.length < 2) return [];
  if (p.every(Number.isSafeInteger) && p.length > 2) {
    // Divide by gcd(p, p'), so that a multiple zero does not lose half of its digits.
    const derivative = p.slice(1).map((c, i) => c * (i + 1));
    const common = derivative.every(Number.isSafeInteger) ? polynomialGCD(p, derivative) : [1];
    if (common.length > 1) p = divideExactly(p, common);
  }
  return roots(p.reverse()).map((z) => ({ re: z.re, im: z.im }));
}

/** Quotient of two polynomials (ascending) without a remainder. */
function divideExactly(p: readonly number[], q: readonly number[]): number[] {
  const rest = [...p];
  const out = new Array<number>(p.length - q.length + 1).fill(0);
  for (let i = out.length - 1; i >= 0; i--) {
    out[i] = rest[i + q.length - 1] / q[q.length - 1];
    for (let j = 0; j < q.length; j++) rest[i + j] -= out[i] * q[j];
  }
  return out;
}

/** The points `(offset + k period - b) / a` in the region. */
function latticePoints(lattice: { offset: Cx; period: Cx }, b: number, a: number, r: PoleRegion) {
  const first = cxScale(cxSub(lattice.offset, { re: b, im: 0 }), 1 / a);
  const step = cxScale(lattice.period, 1 / a);
  const along = step.im === 0 ? 're' : 'im';
  const limits = [0, 1].map((i) => (r[along][i] - first[along]) / step[along]);
  const from = Math.ceil(Math.min(...limits) - 1e-9);
  const to = Math.floor(Math.max(...limits) + 1e-9);
  if (to - from > MAX_CANDIDATES) throw new RangeError(`${NAME}: too many poles in the region`);
  const points: Cx[] = [];
  for (let k = from; k <= to; k++) points.push(cxAdd(first, cxScale(step, k)));
  return points.filter((z) => inside(z, r));
}

/** Winding number of `g` along the boundary of the region, or undefined when it is not smooth. */
function windingNumber(g: Analytic, { re, im }: PoleRegion): number | undefined {
  const corners: Cx[] = [
    { re: re[0], im: im[0] },
    { re: re[1], im: im[0] },
    { re: re[1], im: im[1] },
    { re: re[0], im: im[1] },
  ];
  let smooth = true;
  const turn = (a: Cx, ga: Cx, b: Cx, gb: Cx, depth: number): number => {
    const mid = cxScale(cxAdd(a, b), 0.5);
    const gm = g(mid);
    const first = cxDiv(gm, ga);
    const second = cxDiv(gb, gm);
    const u = Math.atan2(first.im, first.re);
    const v = Math.atan2(second.im, second.re);
    if (Math.abs(u) + Math.abs(v) < 0.8) return u + v;
    if (depth === 0 || Number.isNaN(u + v)) {
      smooth = false;
      return 0;
    }
    return turn(a, ga, mid, gm, depth - 1) + turn(mid, gm, b, gb, depth - 1);
  };
  let total = 0;
  for (let side = 0; side < 4 && smooth; side++) {
    const from = corners[side];
    const delta = cxSub(corners[(side + 1) % 4], from);
    const pieces = 32;
    for (let i = 0; i < pieces && smooth; i++) {
      const a = cxAdd(from, cxScale(delta, i / pieces));
      const b = cxAdd(from, cxScale(delta, (i + 1) / pieces));
      total += turn(a, g(a), b, g(b), 24);
    }
  }
  return smooth ? Math.round(total / (2 * Math.PI)) : undefined;
}

/** Laurent coefficients `c_k r^k` of `f` around `p`, `k = -MAX_ORDER-1 .. 1`, and `max |f|`. */
function laurent(f: Analytic, p: Cx, r: number): { at: (k: number) => Cx; size: number } {
  const values: Cx[] = [];
  let size = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const angle = (2 * Math.PI * (i + 0.5)) / SAMPLES;
    const value = f({ re: p.re + r * Math.cos(angle), im: p.im + r * Math.sin(angle) });
    values.push(value);
    size = Math.max(size, cxAbs(value));
  }
  const at = (k: number): Cx => {
    let sum: Cx = { re: 0, im: 0 };
    values.forEach((value, i) => {
      const angle = (-2 * Math.PI * k * (i + 0.5)) / SAMPLES;
      sum = cxAdd(sum, cxMul(value, { re: Math.cos(angle), im: Math.sin(angle) }));
    });
    return cxScale(sum, 1 / SAMPLES);
  };
  return { at, size };
}

/**
 * Move a zero of `g` to the centroid of the zeros next to it, from
 * `1/(2 pi i) contour integral of (z - p) g'(z) / g(z) dz`. Newton's method finds a multiple zero
 * only to about half of the digits.
 */
function polishZero(g: Analytic, p: Cx, r: number): { zero: Cx; multiplicity: number } {
  const values: Cx[] = [];
  const angles = Array.from({ length: SAMPLES }, (_, i) => (2 * Math.PI * i) / SAMPLES);
  for (const t of angles) {
    values.push(g({ re: p.re + r * Math.cos(t), im: p.im + r * Math.sin(t) }));
  }
  // (z - p) g'(z) = sum k c_k (z - p)^k, from the Fourier coefficients of the samples
  const derivative = angles.map((): Cx => ({ re: 0, im: 0 }));
  for (let k = -SAMPLES / 4; k <= SAMPLES / 4; k++) {
    let c: Cx = { re: 0, im: 0 };
    angles.forEach((t, i) => {
      c = cxAdd(c, cxMul(values[i], { re: Math.cos(k * t), im: -Math.sin(k * t) }));
    });
    angles.forEach((t, i) => {
      const wave = { re: Math.cos(k * t), im: Math.sin(k * t) };
      derivative[i] = cxAdd(derivative[i], cxScale(cxMul(c, wave), k / SAMPLES));
    });
  }
  let count: Cx = { re: 0, im: 0 };
  let moment: Cx = { re: 0, im: 0 };
  angles.forEach((t, i) => {
    const ratio = cxDiv(derivative[i], values[i]);
    count = cxAdd(count, cxScale(ratio, 1 / SAMPLES));
    moment = cxAdd(
      moment,
      cxScale(cxMul(ratio, { re: Math.cos(t), im: Math.sin(t) }), r / SAMPLES)
    );
  });
  const multiplicity = Math.round(count.re);
  if (multiplicity < 1) return { zero: p, multiplicity: 1 };
  const shift = cxScale(moment, 1 / multiplicity);
  return { zero: cxAbs(shift) < r / 2 ? cxAdd(p, shift) : p, multiplicity };
}

/** Zeros in a rectangle of an expression that is analytic there, except for poles. */
function analyticZeros(node: AstNode, varName: string, region: PoleRegion): Cx[] {
  const text = node.toString();
  const g = compileAnalytic(NAME, text, varName);
  // A slightly larger rectangle, so that a zero on the boundary is inside.
  const width = Math.max(region.re[1] - region.re[0], region.im[1] - region.im[0], 1e-6);
  const pad = 0.0137 * width;
  const wide: PoleRegion = {
    re: [region.re[0] - pad, region.re[1] + 1.13 * pad],
    im: [region.im[0] - 0.93 * pad, region.im[1] + 1.07 * pad],
  };
  const turns = windingNumber(g, wide);
  const poles =
    turns === undefined ? 0 : polesIn(node, varName, wide).reduce((s, p) => s + p.order, 0);
  const expected = turns === undefined ? undefined : turns + poles;
  const found: { zero: Cx; multiplicity: number }[] = [];
  const newton = (start: Cx): Cx | undefined => {
    let z = start;
    for (let i = 0; i < 60; i++) {
      const h = 1e-5 * (1 + cxAbs(z));
      const value = g(z);
      if (cxAbs(value) === 0) return z;
      const slope = cxScale(
        cxSub(g({ re: z.re + h, im: z.im }), g({ re: z.re - h, im: z.im })),
        0.5 / h
      );
      let step = cxDiv(value, slope);
      if (!Number.isFinite(step.re + step.im)) return undefined;
      const length = cxAbs(step);
      if (length > 0.25 * width) step = cxScale(step, (0.25 * width) / length);
      z = cxSub(z, step);
      if (length <= 1e-15 * (1 + cxAbs(z))) return z;
      // A multiple zero converges linearly and stalls near sqrt(eps).
      if (i > 25 && length < 1e-6 * (1 + cxAbs(z))) return z;
    }
    return undefined;
  };
  for (const cells of [12, 24, 48]) {
    for (let i = 0; i < cells; i++) {
      for (let j = 0; j < cells; j++) {
        const start = {
          re: wide.re[0] + ((i + 0.5) * (wide.re[1] - wide.re[0])) / cells,
          im: wide.im[0] + ((j + 0.5) * (wide.im[1] - wide.im[0])) / cells,
        };
        const zero = newton(start);
        if (zero === undefined || !inside(zero, wide, 0)) continue;
        const close = 1e-4 * (1 + cxAbs(zero));
        if (found.some((f) => cxAbs(cxSub(f.zero, zero)) < close)) continue;
        found.push(polishZero(g, zero, Math.min(1e-2, 0.01 * width)));
        if (found.length > MAX_CANDIDATES) {
          throw new RangeError(`${NAME}: too many poles in the region`);
        }
      }
    }
    const total = found.reduce((sum, f) => sum + f.multiplicity, 0);
    if (expected === undefined || total === expected) return found.map((f) => f.zero);
  }
  throw new RangeError(
    `${NAME}: could not isolate the zeros of "${text}" in the region; use a smaller region`
  );
}

/** Candidates for the zeros of `node`, which is a factor of a denominator. */
function zeroCandidates(raw: AstNode, varName: string, region: PoleRegion | undefined): Cx[] {
  const node = unwrap(raw);
  if (!containsSymbol(node, varName)) return [];
  const args = node.args ?? [];
  const op = operatorName(node);
  if (op === 'multiply') return args.flatMap((a) => zeroCandidates(a, varName, region));
  if (op === 'divide' || op === 'unaryMinus' || op === 'unaryPlus') {
    return zeroCandidates(args[0], varName, region);
  }
  if (op === 'pow') {
    // A power with the variable in the exponent only has no zero.
    return containsSymbol(args[0], varName) ? zeroCandidates(args[0], varName, region) : [];
  }
  const coefficients = polynomialCoefficients(node, varName);
  if (coefficients !== null) {
    const zeros = polynomialZeros(coefficients);
    return region === undefined ? zeros : zeros.filter((z) => inside(z, region));
  }
  const fn = callName(node);
  if (fn === 'exp') return [];
  if (fn === 'sqrt') return zeroCandidates(args[0], varName, region);
  const search = region ?? DEFAULT_REGION;
  if (fn !== null && fn in LATTICES && args.length === 1) {
    const inner = polynomialCoefficients(args[0], varName);
    if (inner !== null && inner.length === 2 && inner[1] !== 0) {
      return latticePoints(LATTICES[fn], inner[0], inner[1], search);
    }
  }
  return analyticZeros(node, varName, search);
}

/** Candidates for the poles of `node`: every point where one of its parts can be infinite. */
function poleCandidates(raw: AstNode, varName: string, region: PoleRegion | undefined): Cx[] {
  const node = unwrap(raw);
  if (!containsSymbol(node, varName)) return [];
  const args = node.args ?? [];
  const out = args.flatMap((a) => poleCandidates(a, varName, region));
  const op = operatorName(node);
  if (op === 'divide') return [...out, ...zeroCandidates(args[1], varName, region)];
  if (op === 'pow') {
    const power = constantValue(args[1]);
    if (power !== null && power < 0) out.push(...zeroCandidates(args[0], varName, region));
    return out;
  }
  if (op !== null || node.type === 'SymbolNode') return out;
  const fn = callName(node);
  if (fn !== null && args.length === 1 && fn in RECIPROCAL_OF) {
    const denominator = parseTree(`${RECIPROCAL_OF[fn]}(${args[0].toString()})`);
    if (denominator !== null) return [...out, ...zeroCandidates(denominator, varName, region)];
  }
  if (fn === 'zeta' && args.length === 1) {
    const shifted = parseTree(`(${args[0].toString()}) - 1`);
    if (shifted !== null) return [...out, ...zeroCandidates(shifted, varName, region)];
  }
  if (fn === 'gamma' && args.length === 1) {
    const inner = polynomialCoefficients(args[0], varName);
    if (inner !== null && inner.length === 2 && inner[1] !== 0) {
      const lattice = { offset: { re: 0, im: 0 }, period: { re: 1, im: 0 } };
      const points = latticePoints(lattice, inner[0], inner[1], region ?? DEFAULT_REGION);
      return [...out, ...points.filter((z) => inner[0] + inner[1] * z.re < 0.5)];
    }
    throw new RangeError(`${NAME}: the argument of gamma must be linear in ${varName}`);
  }
  if (fn !== null && NO_POLES.has(fn)) return out;
  throw new RangeError(`${NAME}: the poles of "${node.toString()}" are not known`);
}

/** `v` without a part that is rounding noise next to `size`. */
function clean(z: Cx, size: number): Complex {
  const tiny = 4e-15 * size;
  return new Complex(Math.abs(z.re) <= tiny ? 0 : z.re, Math.abs(z.im) <= tiny ? 0 : z.im);
}

/** The pole at a candidate, or undefined when the function has no pole there. */
function classify(f: Analytic, p: Cx, others: readonly Cx[]): FunctionPole | undefined {
  const gap = Math.min(...others.map((o) => cxAbs(cxSub(o, p))), 1);
  let previous = -1;
  let outer: { residue: Cx; size: number } = { residue: { re: 0, im: 0 }, size: 0 };
  // Smaller circles exclude a branch point near p; two equal orders rule out the circles that
  // hold one, and an essential singularity, whose apparent order changes with the radius.
  for (let r = 0.45 * gap, i = 0; i < 5 && r > 1e-6 * (1 + cxAbs(p)); r /= 3, i++) {
    const { at, size } = laurent(f, p, r);
    if (!Number.isFinite(size)) continue;
    let order = MAX_ORDER + 1;
    while (order > 0 && cxAbs(at(-order)) <= 1e-10 * size) order--;
    if (order > MAX_ORDER) {
      previous = -1;
      continue;
    }
    if (order === previous) {
      if (order === 0) return undefined;
      // The larger circle has the smaller rounding error.
      return {
        location: clean(p, 1 + cxAbs(p)),
        order,
        residue: clean(outer.residue, 4 * outer.size),
      };
    }
    outer = { residue: cxScale(at(-1), r), size: size * r };
    previous = order;
  }
  return undefined;
}

function polesIn(tree: AstNode, varName: string, region: PoleRegion | undefined): FunctionPole[] {
  const candidates: Cx[] = [];
  for (const z of poleCandidates(tree, varName, region)) {
    if (region !== undefined && !inside(z, region)) continue;
    if (candidates.every((c) => cxAbs(cxSub(c, z)) > 1e-9 * (1 + cxAbs(z)))) candidates.push(z);
  }
  if (candidates.length === 0) return [];
  const f = compileAnalytic(NAME, tree.toString(), varName);
  return candidates
    .map((p, i) =>
      classify(
        f,
        p,
        candidates.filter((_, j) => j !== i)
      )
    )
    .filter((p) => p !== undefined)
    .sort((a, b) => a.location.re - b.location.re || a.location.im - b.location.im);
}

function checkRegion(options: unknown): PoleRegion | undefined {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError(`${NAME}: options must be an object`);
  }
  for (const key of Object.keys(options)) {
    if (key !== 'region') throw new RangeError(`${NAME}: unknown option "${key}"`);
  }
  const { region } = options as FunctionPolesOptions;
  if (region === undefined) return undefined;
  for (const limits of [region?.re, region?.im] as unknown[]) {
    if (!Array.isArray(limits) || limits.length !== 2) {
      throw new TypeError(`${NAME}: region must be { re: [min, max], im: [min, max] }`);
    }
    const [lo, hi] = limits as unknown[];
    if (typeof lo !== 'number' || typeof hi !== 'number') {
      throw new TypeError(`${NAME}: the limits of the region must be numbers`);
    }
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo > hi) {
      throw new RangeError(`${NAME}: the limits of the region must be finite with min <= max`);
    }
  }
  return region;
}

/**
 * Poles of an expression in the complex plane, with their orders and residues (Mathematica
 * `FunctionPoles[f, x]`, which gives `{location, order}` pairs).
 *
 * Supported are the operators, the elementary functions, `gamma` with a linear argument and
 * `zeta`. Poles that are not separated from a branch cut of the expression are not in the result.
 *
 * @param expr - The expression, for example `'1 / (z^2 + 1)'`
 * @param varName - The variable (default `'x'`)
 * @param options - `{ region }`: the rectangle to search
 * @returns The poles, sorted by real part, then by imaginary part
 * @throws RangeError for an expression that cannot be parsed or evaluated for a complex variable,
 *   that holds a function with unknown poles, or whose denominator zeros cannot be isolated
 *
 * @example
 * functionPoles('1 / (x^2 + 1)') // poles of order 1 at -i and i, with the residues i/2 and -i/2
 * functionPoles('sin(x) / x') // []
 */
export function functionPoles(
  expr: string,
  varName = 'x',
  options: FunctionPolesOptions = {}
): FunctionPole[] {
  if (typeof expr !== 'string') {
    throw new TypeError(`${NAME}: expr must be a string, got ${typeof expr}`);
  }
  if (typeof varName !== 'string' || varName.trim() === '') {
    throw new TypeError(`${NAME}: the variable name must be a non-empty string`);
  }
  const region = checkRegion(options);
  const tree = expr.trim() === '' ? null : parseTree(expr);
  if (tree === null) throw new RangeError(`${NAME}: could not parse "${expr}"`);
  return polesIn(tree, varName, region);
}
