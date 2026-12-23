/**
 * The coefficients of a partial differential equation in divergence form (MATLAB
 * `pdeCoefficients`).
 *
 * @packageDocumentation
 */

import {
  SX_ZERO,
  type Sx,
  sxAdd,
  sxExpand,
  sxFreeSymbols,
  sxHas,
  sxMul,
  sxNeg,
  sxNum,
  sxReplaceKeys,
  sxSub,
  sxSym,
} from '../exact-expression/sx.js';
import { compileSx } from '../exact-expression/sx-compile.js';
import {
  differentiateSx,
  parseSx,
  printSx,
  requireVariable,
  splitEquationText,
  sxIsZero,
  sxToNumber,
} from '../exact-expression/sx-text.js';
import { sxCoefficients, sxSimplify } from '../exact-expression/sx-rational.js';

/**
 * Coefficients of `m*u_tt + d*u_t - div(c*grad(u)) + a*u = f`. For one equation the values are
 * expressions, and `c[i][j]` belongs to the coordinates `i` and `j`. For a system of N equations
 * `m`, `d` and `a` are N-by-N, `f` has N entries, and `c[p][q]` is the matrix that couples
 * equation `p` with function `q`.
 */
export interface PdeCoefficients<T = string> {
  readonly m: T | T[][];
  readonly d: T | T[][];
  readonly c: T[][] | T[][][][];
  readonly a: T | T[][];
  readonly f: T | T[];
  /** The time variable, the coordinates and the functions, in the order of the arguments. */
  readonly time: string;
  readonly coordinates: readonly string[];
  readonly functions: readonly string[];
}

/** Options of {@link pdeCoefficients}. */
export interface PdeCoefficientsOptions {
  /** The space coordinates (default `['x', 'y']`). */
  coordinates?: readonly string[];
  /** The time variable (default `'t'`). */
  time?: string;
}

const CALLER = 'pdeCoefficients';

/** Reads derivative text into symbols `u_p_x_y_`, one symbol for each derivative of a function. */
class PdeReader {
  private readonly values: Sx[] = [];

  constructor(
    readonly functions: readonly string[],
    readonly coordinates: readonly string[],
    readonly time: string
  ) {}

  /** The symbol of a derivative of `u`; the variables are sorted. */
  derivative(u: string, by: readonly string[]): Sx {
    const order = [this.time, ...this.coordinates];
    const sorted = [...by].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    return sxSym([`${u}_p`, ...sorted, ''].join('_'));
  }

  /** The variables of a derivative symbol, or null for another symbol. */
  parts(name: string): { u: string; by: string[] } | null {
    for (const u of this.functions) {
      if (name === u) return { u, by: [] };
      if (name.startsWith(`${u}_p_`)) {
        const by = name.slice(u.length + 3, -1);
        return { u, by: by === '' ? [] : by.split('_') };
      }
    }
    return null;
  }

  /** The total derivative of an expression that can hold the functions. */
  total(e: Sx, v: string): Sx {
    if (v !== this.time && !this.coordinates.includes(v)) {
      throw new RangeError(`${CALLER}: ${v} is not a coordinate or the time ${this.time}`);
    }
    const terms = [differentiateSx(e, v)];
    for (const s of sxFreeSymbols(e)) {
      const p = this.parts(s);
      if (p !== null) terms.push(sxMul(differentiateSx(e, s), this.derivative(p.u, [...p.by, v])));
    }
    return sxAdd(...terms);
  }

  private mark(e: Sx): string {
    this.values.push(e);
    return `(pde_value_${this.values.length - 1}_)`;
  }

  private plain(text: string): Sx {
    let out = text;
    // u(x, y) means u.
    for (const u of this.functions) {
      out = out.replace(new RegExp(`\\b${u}\\s*\\([^()]*\\)`, 'g'), u);
    }
    const e = parseSx(out);
    const table = new Map<string, Sx>();
    this.values.forEach((v, k) => table.set(sxSym(`pde_value_${k}_`).key, v));
    return sxReplaceKeys(e, table);
  }

  private args(text: string): string[] {
    const out = [''];
    let depth = 0;
    for (const ch of text) {
      if (ch === '(' || ch === '[') depth++;
      if (ch === ')' || ch === ']') depth--;
      if (ch === ',' && depth === 0) out.push('');
      else out[out.length - 1] += ch;
    }
    return out.map((s) => s.trim());
  }

  private apply(name: string, args: string[]): Sx {
    const [inner] = args;
    if (name === 'laplacian') {
      const e = this.read(inner);
      return sxAdd(...this.coordinates.map((v) => this.total(this.total(e, v), v)));
    }
    if (name === 'divergence') {
      // divergence(k*gradient(w)): the argument is linear in the gradient.
      const at = inner.search(/\bgradient\s*\(/);
      if (at < 0) throw new SyntaxError(`${CALLER}: write divergence(c*gradient(u))`);
      const open = inner.indexOf('(', at);
      const stop = closeOf(inner, open);
      const w = this.read(this.args(inner.slice(open + 1, stop))[0]);
      const e = this.read(`${inner.slice(0, at)}(gradient_mark_)${inner.slice(stop + 1)}`);
      const c = sxCoefficients(sxExpand(e), 'gradient_mark_');
      if (c === null || c.length !== 2 || !sxIsZero(c[0])) {
        throw new SyntaxError(`${CALLER}: write divergence(c*gradient(u))`);
      }
      return sxAdd(...this.coordinates.map((v) => this.total(sxMul(c[1], this.total(w, v)), v)));
    }
    let e = this.read(inner);
    if (args.length < 2) throw new SyntaxError(`${CALLER}: diff needs a variable`);
    for (let k = 1; k < args.length; k++) {
      const times = /^\d+$/.test(args[k + 1] ?? '') ? Number(args[k + 1]) : 1;
      for (let j = 0; j < times; j++) e = this.total(e, args[k]);
      if (/^\d+$/.test(args[k + 1] ?? '')) k++;
    }
    return e;
  }

  read(text: string): Sx {
    let out = '';
    let rest = text;
    for (;;) {
      const found = /\b(diff|laplacian|divergence)\s*\(/.exec(rest);
      if (found === null) break;
      const open = found.index + found[0].length - 1;
      const stop = closeOf(rest, open);
      const e = this.apply(found[1], this.args(rest.slice(open + 1, stop)));
      out += rest.slice(0, found.index) + this.mark(e);
      rest = rest.slice(stop + 1);
    }
    return this.plain(out + rest);
  }
}

/** The position of the parenthesis that closes the one at `open`. */
function closeOf(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) return i;
  }
  throw new SyntaxError(`${CALLER}: "${text}" has an open parenthesis`);
}

/**
 * Read the coefficients `m, d, c, a, f` of `m*u_tt + d*u_t - div(c*grad(u)) + a*u = f` from a
 * partial differential equation (MATLAB `pdeCoefficients`).
 *
 * @param equations - Equation or list of equations. Derivatives are `diff(u, x, 2)`,
 *   `diff(k*diff(u, x), x)`, `laplacian(u)` and `divergence(k*gradient(u))`; `u(t,x,y)` means `u`.
 * @param functions - The unknown function, or a list with one name per equation
 * @param options - `coordinates` (default `['x', 'y']`) and `time` (default `'t'`)
 * @returns The coefficients as text. A coefficient can hold `u` and its first derivatives, written
 *   `diff(u, x)`. Terms that do not fit the form, such as a convection term, go to `f`.
 * @throws RangeError for derivatives of order above 2, and mixed derivatives in time and space
 *
 * @example
 * const { d, c, f } = pdeCoefficients('diff(u, t) = 3*laplacian(u) + x', 'u');
 * // d: '1', c: [['3', '0'], ['0', '3']], f: 'x'
 */
export function pdeCoefficients(
  equations: string | readonly string[],
  functions: string | readonly string[],
  options: PdeCoefficientsOptions = {}
): PdeCoefficients {
  const single = typeof functions === 'string';
  const names = (single ? [functions] : [...functions]).map((u) =>
    requireVariable(typeof u === 'string' ? u.replace(/\(.*\)$/, '').trim() : u, CALLER, 'function')
  );
  const time = requireVariable(options.time ?? 't', CALLER, 'time');
  const coordinates = [...(options.coordinates ?? ['x', 'y'])].map((v) =>
    requireVariable(v, CALLER, 'coordinate')
  );
  if (coordinates.length === 0 || coordinates.length > 3) {
    throw new RangeError(`${CALLER}: give one to three coordinates`);
  }
  const list = typeof equations === 'string' ? [equations] : equations;
  if (!Array.isArray(list) || list.some((e) => typeof e !== 'string')) {
    throw new TypeError(`${CALLER}: the equations must be text`);
  }
  if (list.length !== names.length || names.length === 0) {
    throw new RangeError(`${CALLER}: ${names.length} function(s) need as many equations`);
  }
  const reader = new PdeReader(names, coordinates, time);
  const D = coordinates.length;
  const rows = (list as string[]).map((text) => {
    const [left, right] = splitEquationText(text, CALLER);
    let rest = sxExpand(sxSub(reader.read(left), right === null ? SX_ZERO : reader.read(right)));
    for (const s of sxFreeSymbols(rest)) {
      const p = reader.parts(s);
      if (p === null) continue;
      const times = p.by.filter((v) => v === time).length;
      if (p.by.length > 2 || (times === 1 && p.by.length === 2)) {
        throw new RangeError(
          `${CALLER}: ${shown(reader, s)} does not fit the form of the equation`
        );
      }
    }
    /** Take `coefficient*symbol` out of the rest; null when the symbol is not a linear factor. */
    const take = (symbol: Sx): Sx => {
      if (symbol.kind !== 'sym' || !sxHas(rest, symbol.name)) return SX_ZERO;
      const c = sxCoefficients(rest, symbol.name);
      if (c === null || c.length !== 2) {
        if (reader.parts(symbol.name)?.by.length === 2) {
          throw new RangeError(
            `${CALLER}: the equation is not linear in ${shown(reader, symbol.name)}`
          );
        }
        return SX_ZERO;
      }
      rest = c[0];
      return sxSimplify(c[1]);
    };
    const m = names.map((u) => take(reader.derivative(u, [time, time])));
    const d = names.map((u) => take(reader.derivative(u, [time])));
    const c = names.map((u) => {
      const own = coordinates.map(() => coordinates.map((): Sx => SX_ZERO));
      for (let i = 0; i < D; i++) {
        for (let j = i; j < D; j++) {
          const v = take(reader.derivative(u, [coordinates[i], coordinates[j]]));
          own[i][j] = sxNeg(i === j ? v : sxMul(sxNum(1, 2), v));
          own[j][i] = own[i][j];
        }
      }
      return own;
    });
    // -div(c*grad u) also holds first derivatives of c; take them out of the rest.
    c.forEach((own, q) => {
      coordinates.forEach((v, i) => {
        coordinates.forEach((w, j) => {
          rest = sxAdd(rest, sxMul(reader.total(own[i][j], v), reader.derivative(names[q], [w])));
        });
      });
    });
    rest = sxExpand(rest);
    if ([...sxFreeSymbols(rest)].some((s) => (reader.parts(s)?.by.length ?? 0) > 1)) {
      throw new RangeError(
        `${CALLER}: a coefficient of a second derivative holds first derivatives`
      );
    }
    const a = names.map((u) => take(sxSym(u)));
    return { m, d, c, a, f: sxSimplify(sxNeg(rest)) };
  });
  const text = (e: Sx): string => {
    let out = printSx(e);
    for (const s of sxFreeSymbols(e)) {
      if ((reader.parts(s)?.by.length ?? 0) > 0) out = out.split(s).join(shown(reader, s));
    }
    return out;
  };
  const common = { time, coordinates, functions: names };
  if (single) {
    const [r] = rows;
    return {
      m: text(r.m[0]),
      d: text(r.d[0]),
      c: r.c[0].map((v) => v.map(text)),
      a: text(r.a[0]),
      f: text(r.f),
      ...common,
    };
  }
  return {
    m: rows.map((r) => r.m.map(text)),
    d: rows.map((r) => r.d.map(text)),
    c: rows.map((r) => r.c.map((v) => v.map((w) => w.map(text)))),
    a: rows.map((r) => r.a.map(text)),
    f: rows.map((r) => text(r.f)),
    ...common,
  };
}

const shown = (reader: PdeReader, name: string): string => {
  const p = reader.parts(name);
  return p === null ? name : `diff(${[p.u, ...p.by].join(', ')})`;
};

/** The state at which a coefficient function is evaluated: time, coordinates, `u`, `diff(u, x)`. */
export type PdeCoefficientState = Readonly<Record<string, number>>;

/** A numeric coefficient: a number, or a function of the state. */
export type NumericPdeCoefficient = number | ((state: PdeCoefficientState) => number);

/**
 * Convert symbolic PDE coefficients to numbers and functions (MATLAB `pdeCoefficientsToDouble`).
 *
 * @param coefficients - The result of {@link pdeCoefficients}
 * @param parameters - Values of the other symbols, such as `{ k: 0.5 }`
 * @returns The same record; a constant becomes a number, another entry a function of the state
 *   `{ t, x, y, u, 'diff(u, x)' }`
 * @throws RangeError when a symbol is not a coordinate, the time, a function or a parameter
 *
 * @example
 * const k = pdeCoefficientsToDouble(pdeCoefficients('diff(u, t) = x*laplacian(u)', 'u'));
 * // k.d => 1, k.c[0][0]({ x: 2 }) => 2
 */
export function pdeCoefficientsToDouble(
  coefficients: PdeCoefficients,
  parameters: Readonly<Record<string, number>> = {}
): PdeCoefficients<NumericPdeCoefficient> {
  const caller = 'pdeCoefficientsToDouble';
  if (typeof coefficients !== 'object' || coefficients === null || !Array.isArray(coefficients.c)) {
    throw new TypeError(`${caller}: give the result of pdeCoefficients`);
  }
  for (const [name, v] of Object.entries(parameters)) {
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new TypeError(`${caller}: the parameter ${name} must be a finite number`);
    }
  }
  const { time, coordinates, functions } = coefficients;
  const convert = (text: string): NumericPdeCoefficient => {
    const labels: string[] = [];
    const plain = text.replace(/diff\([^()]*\)/g, (s) => {
      if (!labels.includes(s)) labels.push(s);
      return `pde_slope_${labels.indexOf(s)}_`;
    });
    const e = parseSx(plain);
    const slopes = labels.map((_, k) => `pde_slope_${k}_`);
    const given = Object.keys(parameters);
    const states = [time, ...coordinates, ...functions];
    const names = [...given, ...states, ...slopes];
    const keys = [...given, ...states, ...labels];
    const f = compileSx(e, names, caller);
    if (![...states, ...slopes].some((s) => sxHas(e, s))) {
      const exact = given.some((s) => sxHas(e, s)) ? null : sxToNumber(e);
      return exact ?? f(names.map((s) => parameters[s] ?? NaN));
    }
    const used = names.map((s) => sxHas(e, s));
    return (state) =>
      f(
        keys.map((k, i) => {
          if (!used[i]) return 0;
          const v = i < given.length ? parameters[k] : state[k];
          if (typeof v !== 'number')
            throw new TypeError(`${caller}: the state needs a number ${k}`);
          return v;
        })
      );
  };
  type Nested = string | readonly Nested[];
  type Converted = NumericPdeCoefficient | Converted[];
  const walk = (v: Nested): Converted => (typeof v === 'string' ? convert(v) : v.map(walk));
  const as = <T extends Nested, R>(v: T): R => walk(v) as R;
  return {
    m: as(coefficients.m),
    d: as(coefficients.d),
    c: as(coefficients.c),
    a: as(coefficients.a),
    f: as(coefficients.f),
    time,
    coordinates,
    functions,
  };
}
