/**
 * Scalar terms of the problem-based optimization API.
 *
 * A term is an exact quadratic polynomial in the variable elements plus a weighted sum of
 * nonlinear atoms. Linear and quadratic problems are read off the polynomial part, and the
 * gradient of the rest comes from reverse-mode differentiation.
 *
 * @packageDocumentation
 */

/** One element of an optimization variable. */
export interface VariableCell {
  /** Order of creation; the smaller id comes first in a product. */
  readonly id: number;
  /** Name for display, such as `x[2]`. */
  readonly label: string;
  /** Name of the variable. */
  readonly variable: string;
  /** Flat index in the variable. */
  readonly index: number;
}

/** A user function called on terms; its outputs are shared by several atoms. */
export interface BlackBoxCall {
  /** Name for display. */
  name: string;
  /** Flattened inputs. */
  inputs: readonly ScalarTerm[];
  /** Flattened outputs at an input point. */
  run: (inputs: readonly number[]) => number[];
}

/** A nonlinear building block. */
export type Atom =
  | { kind: 'product' | 'quotient'; args: readonly [ScalarTerm, ScalarTerm] }
  | { kind: 'power'; args: readonly [ScalarTerm]; exponent: number }
  | { kind: 'function'; args: readonly [ScalarTerm]; name: SmoothFunctionName }
  | { kind: 'norm'; args: readonly ScalarTerm[] }
  | { kind: 'call'; args: readonly ScalarTerm[]; call: BlackBoxCall; output: number };

/** Value and derivative of each elementwise function. */
export const SMOOTH_FUNCTIONS = {
  exp: [Math.exp, Math.exp],
  log: [Math.log, (x: number) => 1 / x],
  sqrt: [Math.sqrt, (x: number) => 0.5 / Math.sqrt(x)],
  sin: [Math.sin, Math.cos],
  cos: [Math.cos, (x: number) => -Math.sin(x)],
  tan: [Math.tan, (x: number) => 1 + Math.tan(x) ** 2],
  asin: [Math.asin, (x: number) => 1 / Math.sqrt((1 - x) * (1 + x))],
  acos: [Math.acos, (x: number) => -1 / Math.sqrt((1 - x) * (1 + x))],
  atan: [Math.atan, (x: number) => 1 / (1 + x * x)],
  sinh: [Math.sinh, Math.cosh],
  cosh: [Math.cosh, Math.sinh],
  tanh: [Math.tanh, (x: number) => 1 / Math.cosh(x) ** 2],
  asinh: [Math.asinh, (x: number) => 1 / Math.hypot(x, 1)],
  acosh: [Math.acosh, (x: number) => 1 / Math.sqrt((x - 1) * (x + 1))],
  atanh: [Math.atanh, (x: number) => 1 / ((1 - x) * (1 + x))],
} satisfies Record<string, [(x: number) => number, (x: number) => number]>;

/** Name of an elementwise function that expressions support. */
export type SmoothFunctionName = keyof typeof SMOOTH_FUNCTIONS;

/** Immutable scalar term. */
export class ScalarTerm {
  /**
   * Create a term.
   *
   * @param constant - Constant part.
   * @param linear - Coefficient of each variable element.
   * @param quadratic - Coefficient of each product `a·b` with `a.id ≤ b.id`.
   * @param atoms - Weight of each nonlinear atom.
   */
  constructor(
    readonly constant: number,
    readonly linear: ReadonlyMap<VariableCell, number> = new Map(),
    readonly quadratic: ReadonlyMap<VariableCell, ReadonlyMap<VariableCell, number>> = new Map(),
    readonly atoms: ReadonlyMap<Atom, number> = new Map()
  ) {}

  /** Degree: 0, 1 or 2 for a polynomial, and `Infinity` with nonlinear atoms. */
  get degree(): number {
    if (this.atoms.size > 0) return Infinity;
    return this.quadratic.size > 0 ? 2 : this.linear.size > 0 ? 1 : 0;
  }
}

/** The constant zero. */
export const ZERO_TERM = new ScalarTerm(0);

/** The term of one variable element. */
export const cellTerm = (cell: VariableCell): ScalarTerm => new ScalarTerm(0, new Map([[cell, 1]]));

const atomTerm = (atom: Atom): ScalarTerm =>
  new ScalarTerm(0, new Map(), new Map(), new Map([[atom, 1]]));

function bump<K>(map: Map<K, number>, key: K, value: number): void {
  const v = (map.get(key) ?? 0) + value;
  if (v === 0) map.delete(key);
  else map.set(key, v);
}

/** Weighted sum of terms. */
export function combineTerms(parts: Iterable<readonly [number, ScalarTerm]>): ScalarTerm {
  let constant = 0;
  const linear = new Map<VariableCell, number>();
  const quadratic = new Map<VariableCell, Map<VariableCell, number>>();
  const atoms = new Map<Atom, number>();
  for (const [w, t] of parts) {
    if (w === 0) continue;
    constant += w * t.constant;
    for (const [c, v] of t.linear) bump(linear, c, w * v);
    for (const [a, row] of t.quadratic) {
      let target = quadratic.get(a);
      if (!target) quadratic.set(a, (target = new Map()));
      for (const [b, v] of row) bump(target, b, w * v);
      if (target.size === 0) quadratic.delete(a);
    }
    for (const [atom, v] of t.atoms) bump(atoms, atom, w * v);
  }
  return new ScalarTerm(constant, linear, quadratic, atoms);
}

/** Product of two terms; exact when the degrees add up to at most 2. */
export function multiplyTerms(p: ScalarTerm, q: ScalarTerm): ScalarTerm {
  if (p.degree === 0) return combineTerms([[p.constant, q]]);
  if (q.degree === 0) return combineTerms([[q.constant, p]]);
  if (p.degree > 1 || q.degree > 1) return atomTerm({ kind: 'product', args: [p, q] });
  const linear = new Map<VariableCell, number>();
  for (const [c, v] of p.linear) bump(linear, c, v * q.constant);
  for (const [c, v] of q.linear) bump(linear, c, v * p.constant);
  const quadratic = new Map<VariableCell, Map<VariableCell, number>>();
  for (const [a, v] of p.linear) {
    for (const [b, w] of q.linear) {
      const [lo, hi] = a.id <= b.id ? [a, b] : [b, a];
      let row = quadratic.get(lo);
      if (!row) quadratic.set(lo, (row = new Map()));
      bump(row, hi, v * w);
      if (row.size === 0) quadratic.delete(lo);
    }
  }
  return new ScalarTerm(p.constant * q.constant, linear, quadratic);
}

/** Quotient of two terms. */
export function divideTerms(p: ScalarTerm, q: ScalarTerm): ScalarTerm {
  if (q.degree === 0) {
    if (q.constant === 0) throw new RangeError('OptimizationExpression: division by zero');
    return combineTerms([[1 / q.constant, p]]);
  }
  return atomTerm({ kind: 'quotient', args: [p, q] });
}

/** Constant power of a term. */
export function raiseTerm(p: ScalarTerm, exponent: number): ScalarTerm {
  if (exponent === 0) return new ScalarTerm(1);
  if (exponent === 1) return p;
  if (p.degree === 0) return new ScalarTerm(p.constant ** exponent);
  if (exponent === 2 && p.degree === 1) return multiplyTerms(p, p);
  return atomTerm({ kind: 'power', args: [p], exponent });
}

/** Elementwise function of a term. */
export function functionTerm(name: SmoothFunctionName, p: ScalarTerm): ScalarTerm {
  if (p.degree === 0) return new ScalarTerm(SMOOTH_FUNCTIONS[name][0](p.constant));
  return atomTerm({ kind: 'function', args: [p], name });
}

/** Euclidean norm of a list of terms. */
export function normTerm(args: readonly ScalarTerm[]): ScalarTerm {
  if (args.every((t) => t.degree === 0)) {
    return new ScalarTerm(Math.hypot(...args.map((t) => t.constant)));
  }
  return atomTerm({ kind: 'norm', args });
}

/** One output of a user function. */
export const callTerm = (call: BlackBoxCall, output: number): ScalarTerm =>
  atomTerm({ kind: 'call', args: call.inputs, call, output });

/** Evaluation of terms at one point; atoms and calls that terms share run once. */
export class TermEvaluator {
  private readonly values = new Map<Atom, number>();
  private readonly calls = new Map<BlackBoxCall, { x: number[]; y: number[] }>();
  private readonly jacobians = new Map<BlackBoxCall, number[][]>();

  /**
   * Create the evaluator.
   *
   * @param at - Value of each variable element.
   */
  constructor(private readonly at: (cell: VariableCell) => number) {}

  /** Value of a term. */
  value(t: ScalarTerm): number {
    let s = t.constant;
    for (const [c, v] of t.linear) s += v * this.at(c);
    for (const [a, row] of t.quadratic) {
      const xa = this.at(a);
      for (const [b, v] of row) s += v * xa * this.at(b);
    }
    for (const [atom, w] of t.atoms) s += w * this.atom(atom);
    return s;
  }

  private run(call: BlackBoxCall): { x: number[]; y: number[] } {
    let r = this.calls.get(call);
    if (!r) {
      const x = call.inputs.map((t) => this.value(t));
      this.calls.set(call, (r = { x, y: call.run(x) }));
    }
    return r;
  }

  private atom(a: Atom): number {
    const known = this.values.get(a);
    if (known !== undefined) return known;
    let v: number;
    switch (a.kind) {
      case 'product':
        v = this.value(a.args[0]) * this.value(a.args[1]);
        break;
      case 'quotient':
        v = this.value(a.args[0]) / this.value(a.args[1]);
        break;
      case 'power':
        v = this.value(a.args[0]) ** a.exponent;
        break;
      case 'function':
        v = SMOOTH_FUNCTIONS[a.name][0](this.value(a.args[0]));
        break;
      case 'norm':
        v = Math.hypot(...a.args.map((t) => this.value(t)));
        break;
      case 'call':
        v = this.run(a.call).y[a.output];
        break;
    }
    this.values.set(a, v);
    return v;
  }

  /** Partial derivatives of an atom with respect to its arguments. */
  private partials(a: Atom): number[] {
    const x = (i: number): number => this.value(a.args[i]);
    switch (a.kind) {
      case 'product':
        return [x(1), x(0)];
      case 'quotient':
        return [1 / x(1), -x(0) / x(1) ** 2];
      case 'power':
        return [a.exponent * x(0) ** (a.exponent - 1)];
      case 'function':
        return [SMOOTH_FUNCTIONS[a.name][1](x(0))];
      case 'norm': {
        const r = this.atom(a);
        // At the kink of the norm the zero vector is a subgradient.
        return a.args.map((_, i) => (r === 0 ? 0 : x(i) / r));
      }
      case 'call': {
        let J = this.jacobians.get(a.call);
        if (!J) {
          const at = this.run(a.call).x;
          J = at.map((v, i) => {
            const h = Math.cbrt(Number.EPSILON) * Math.max(1, Math.abs(v));
            const shift = (d: number): number[] =>
              a.call.run(at.map((e, k) => (k === i ? e + d : e)));
            const hi = shift(h);
            const lo = shift(-h);
            return hi.map((e, k) => (e - lo[k]) / (2 * h));
          });
          this.jacobians.set(a.call, J);
        }
        return J.map((column) => column[a.output]);
      }
    }
  }

  /** Gradient of a term, one entry per variable element that has an influence. */
  gradient(t: ScalarTerm): Map<VariableCell, number> {
    const out = new Map<VariableCell, number>();
    const order: Atom[] = [];
    const seen = new Set<Atom>();
    const visit = (s: ScalarTerm): void => {
      for (const a of s.atoms.keys()) {
        if (seen.has(a)) continue;
        seen.add(a);
        a.args.forEach(visit);
        order.push(a);
      }
    };
    visit(t);
    const adjoint = new Map<Atom, number>();
    const push = (s: ScalarTerm, w: number): void => {
      if (w === 0) return;
      for (const [c, v] of s.linear) bump(out, c, w * v);
      for (const [a, row] of s.quadratic) {
        for (const [b, v] of row) {
          bump(out, a, w * v * this.at(b));
          bump(out, b, w * v * this.at(a));
        }
      }
      for (const [a, v] of s.atoms) adjoint.set(a, (adjoint.get(a) ?? 0) + w * v);
    };
    push(t, 1);
    for (let i = order.length - 1; i >= 0; i--) {
      const a = order[i];
      const w = adjoint.get(a) ?? 0;
      if (w === 0) continue;
      const d = this.partials(a);
      a.args.forEach((s, k) => push(s, w * d[k]));
    }
    return out;
  }
}

/** Every variable element that a term uses. */
export function collectCells(terms: Iterable<ScalarTerm>): Set<VariableCell> {
  const out = new Set<VariableCell>();
  const seen = new Set<Atom>();
  const visit = (t: ScalarTerm): void => {
    for (const c of t.linear.keys()) out.add(c);
    for (const [a, row] of t.quadratic) {
      out.add(a);
      for (const b of row.keys()) out.add(b);
    }
    for (const a of t.atoms.keys()) {
      if (seen.has(a)) continue;
      seen.add(a);
      a.args.forEach(visit);
    }
  };
  for (const t of terms) visit(t);
  return out;
}

function atomText(a: Atom): string {
  switch (a.kind) {
    case 'product':
      return `(${termText(a.args[0])})*(${termText(a.args[1])})`;
    case 'quotient':
      return `(${termText(a.args[0])})/(${termText(a.args[1])})`;
    case 'power':
      return `(${termText(a.args[0])})^${a.exponent}`;
    case 'function':
      return `${a.name}(${termText(a.args[0])})`;
    case 'norm':
      return `norm([${a.args.map(termText).join(', ')}])`;
    case 'call':
      return `${a.call.name}(${a.args.map(termText).join(', ')})[${a.output}]`;
  }
}

/** Text of a term, such as `2*x[0] + x[1]^2 - 3`. */
export function termText(t: ScalarTerm): string {
  const parts: [number, string][] = [];
  for (const [a, row] of t.quadratic) {
    for (const [b, v] of row) parts.push([v, a === b ? `${a.label}^2` : `${a.label}*${b.label}`]);
  }
  for (const [c, v] of t.linear) parts.push([v, c.label]);
  for (const [a, v] of t.atoms) parts.push([v, atomText(a)]);
  if (t.constant !== 0 || parts.length === 0) parts.push([t.constant, '']);
  return parts
    .map(([v, text], i) => {
      const size = Math.abs(v);
      const body = text === '' ? String(size) : size === 1 ? text : `${size}*${text}`;
      const sign = v < 0 ? '-' : '+';
      return i === 0 ? (v < 0 ? `-${body}` : body) : ` ${sign} ${body}`;
    })
    .join('');
}
