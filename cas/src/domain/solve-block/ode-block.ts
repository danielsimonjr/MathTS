/**
 * Mathcad `Odesolve`: differential equations of any order as text, with conditions at one or both
 * ends of the interval, solved to interpolating functions.
 *
 * @packageDocumentation
 */

import { Unit, type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  derivedUnitScale,
  isUnitValue,
  offsetFreeUnit,
  unitToNumber,
  valuelessUnit,
  wrapUnit,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';
import { evaluate } from '../../../../functions/src/support/evaluate.js';
import { bvp4c, bvpinit } from '../../../../functions/src/numeric/ode-1634/bvp-collocation.js';
import { solveIvp } from '../../../../functions/src/numeric/ode-1634/solve-ivp.js';
import type { OdeMethod } from '../../../../functions/src/numeric/ode-1634/types.js';
import {
  assertKnownOptions,
  convergenceError,
  optSolveLinear,
} from '../../../../functions/src/numeric/optimize/validation.js';
import { compileText, type CompiledConstraint } from './relations.js';
import type { SolveBlockValues } from './unknowns.js';

/** Options of `odesolve` of a solve block. */
export interface OdeBlockOptions {
  /** The end of the interval; the solution starts at the point of the conditions. */
  to: NumericOrUnit;
  /** The other end, needed only when every condition stands at `to`. */
  from?: NumericOrUnit;
  /** Name of the independent variable (default: the argument of the functions in the equations). */
  variable?: string;
  /** Method for conditions at one end (default `'LSODA'`, which changes to a stiff method itself). */
  method?: OdeMethod;
  /** Relative tolerance (default: the tolerance of the block). */
  tol?: number;
  /**
   * First guess of the functions, for conditions at both ends: a value or a function of the
   * variable. The default is the line through the values that the conditions give.
   */
  guess?: Readonly<Record<string, NumericOrUnit | ((t: NumericOrUnit) => NumericOrUnit)>>;
  /** Units of the functions, when no condition shows them (`"y(0) = 0"`). */
  units?: Readonly<Record<string, string>>;
  /** Largest number of mesh points, for conditions at both ends (default `5000`). */
  maxNodes?: number;
}

/** A solution of `odesolve`, a function on the interval. */
export interface OdeBlockFunction {
  /** The value at `t`, which must lie in the interval. */
  (t: NumericOrUnit): NumericOrUnit;
  /** The derivative at `t` of an order from `1` to the order of the equation (default `1`). */
  derivative(t: NumericOrUnit, order?: number): NumericOrUnit;
  /** The ends of the interval, in ascending order. */
  readonly interval: readonly [NumericOrUnit, NumericOrUnit];
}

const ALLOWED = new Set(['to', 'from', 'variable', 'method', 'tol', 'guess', 'units', 'maxNodes']);

/** A use of an unknown function in a text: `name''(argument)`. */
interface Reference {
  readonly name: string;
  readonly order: number;
  readonly argument: string;
}

/** Replace each use of an unknown function by the identifier that `rename` returns. */
function rewrite(
  fn: string,
  text: string,
  names: readonly string[],
  rename: (use: Reference) => string
): string {
  const use = new RegExp(`(?<![\\w.])(${names.join('|')})(?!\\w)('*)\\s*(\\()?`, 'g');
  let out = '';
  let from = 0;
  for (let m = use.exec(text); m !== null; m = use.exec(text)) {
    if (m[3] === undefined) {
      throw new SyntaxError(`${fn}: write "${m[1]}" with its argument in "${text}"`);
    }
    const open = use.lastIndex;
    let depth = 1;
    let end = open;
    while (end < text.length && depth > 0) {
      if (text[end] === '(') depth++;
      if (text[end] === ')') depth--;
      end++;
    }
    if (depth !== 0) throw new SyntaxError(`${fn}: unbalanced parentheses in "${text}"`);
    const argument = text.slice(open, end - 1).trim();
    out += text.slice(from, m.index) + rename({ name: m[1], order: m[2].length, argument });
    from = end;
    use.lastIndex = end;
  }
  return out + text.slice(from);
}

/**
 * Solve `residual(h) = 0` for a residual that is linear in `h`: the highest derivatives of the
 * equations, or the start values in the conditions.
 */
function solveLinearIn(
  fn: string,
  what: string,
  n: number,
  residual: (h: number[]) => number[]
): number[] {
  const zero = new Array<number>(n).fill(0);
  const r0 = residual(zero);
  const columns = zero.map((_, j) => {
    const h = [...zero];
    h[j] = 1;
    return residual(h).map((v, i) => v - r0[i]);
  });
  const A = r0.map((_, i) => columns.map((c) => c[i]));
  // A trial step outside the domain of a function: the integrator takes a smaller step.
  if (![...r0, ...A.flat()].every(Number.isFinite)) return new Array<number>(n).fill(Number.NaN);
  if (A.some((row) => row.every((v) => v === 0))) {
    throw new RangeError(`${fn}: the equations do not determine ${what}`);
  }
  // A row of a stiff or badly scaled equation must not hide the others from the pivot search.
  const scale = A.map((row) => row.reduce((m, v) => Math.max(m, Math.abs(v)), 0));
  const x = optSolveLinear(
    A.map((row, i) => row.map((v) => v / scale[i])),
    r0.map((v, i) => -v / scale[i]),
    fn
  );
  residual(x).forEach((v, i) => {
    const size = A[i].reduce((s, a, j) => s + Math.abs(a * x[j]), Math.abs(r0[i]));
    if (Math.abs(v) > 1e-8 * Math.max(size, scale[i])) {
      throw new RangeError(`${fn}: the equations must be linear in ${what}`);
    }
  });
  return x;
}

/** Solve the differential equations among `texts` for the functions `names`. */
export function solveOdeBlock(
  fn: string,
  texts: readonly string[],
  names: readonly string[],
  options: OdeBlockOptions,
  scope: Readonly<Record<string, unknown>>
): OdeBlockFunction[] {
  assertKnownOptions(fn, options, ALLOWED);
  const { to, from, method = 'LSODA', guess = {}, units = {}, maxNodes = 5000 } = options;
  const tol = options.tol ?? 1e-8;
  if (!(tol > 0)) throw new RangeError(`${fn}: tol must be positive`);
  if (names.length === 0) throw new RangeError(`${fn}: name at least one function`);
  for (const name of [...Object.keys(guess), ...Object.keys(units)]) {
    if (!names.includes(name))
      throw new TypeError(`${fn}: "${name}" is not a function to solve for`);
  }

  // Split the texts: an equation uses the functions at the variable, a condition at points.
  const uses = texts.map((text) => {
    const found: Reference[] = [];
    rewrite(fn, text, names, (use) => {
      found.push(use);
      return 'x';
    });
    if (found.length === 0) throw new RangeError(`${fn}: "${text}" uses none of the functions`);
    return found;
  });
  const variable = options.variable ?? inferVariable(fn, uses, scope);
  const isEquation = uses.map((found, i) => {
    const count = found.filter((use) => use.argument === variable).length;
    if (count !== 0 && count !== found.length) {
      throw new RangeError(`${fn}: "${texts[i]}" mixes "${variable}" with other arguments`);
    }
    return count !== 0;
  });
  const orders = names.map((name) =>
    uses.reduce(
      (m, found, i) =>
        isEquation[i] ? found.reduce((k, u) => (u.name === name ? Math.max(k, u.order) : k), m) : m,
      0
    )
  );
  orders.forEach((order, i) => {
    if (order === 0) throw new RangeError(`${fn}: no equation has a derivative of "${names[i]}"`);
  });
  const size = orders.reduce((s, k) => s + k, 0);
  const offsets = orders.map((_, i) => orders.slice(0, i).reduce((s, k) => s + k, 0));
  const equationCount = isEquation.filter(Boolean).length;
  if (equationCount !== names.length) {
    throw new RangeError(`${fn}: ${names.length} function(s) need as many equations`);
  }
  if (texts.length - equationCount !== size) {
    throw new RangeError(
      `${fn}: the equations need ${size} condition(s), got ${texts.length - equationCount}`
    );
  }

  // The interval, as numbers in the unit of `to`.
  const timeUnit = isUnitValue(to) ? valuelessUnit(to) : null;
  const time = (v: unknown, role: string): number => {
    const t =
      timeUnit !== null && isUnitValue(v)
        ? unitToNumber(fn, v, timeUnit, role)
        : timeUnit === null || v === 0
          ? v
          : undefined;
    if (typeof t !== 'number') {
      const kind = timeUnit === null ? 'a number' : `a Unit in ${timeUnit.formatUnits()}`;
      throw new TypeError(`${fn}: ${role} must be ${kind}`);
    }
    if (!Number.isFinite(t)) throw new RangeError(`${fn}: ${role} must be finite`);
    return t;
  };
  const end = time(to, 'to');
  const points: number[] = [];
  const pointOf = (argument: string): number => {
    const t = time(evaluate(argument, { ...scope }), `the point "${argument}"`);
    const known = points.findIndex((p) => Math.abs(p - t) <= 1e-12 * Math.max(1, Math.abs(p)));
    return known >= 0 ? known : points.push(t) - 1;
  };
  const token = (name: string, order: number): string => `${name}__d${order}`;
  const equations: CompiledConstraint[] = [];
  const conditions: CompiledConstraint[] = [];
  /** `y^(k)(p) = value` with a value that does not use the functions. */
  const direct: { name: string; order: number; point: number; value: unknown }[] = [];
  texts.forEach((text, i) => {
    const renamed = rewrite(fn, text, names, ({ name, order, argument }) => {
      if (isEquation[i]) return token(name, order);
      if (order >= orders[names.indexOf(name)]) {
        throw new RangeError(
          `${fn}: the derivative in "${text}" is not below the order of "${name}"`
        );
      }
      return `${token(name, order)}_p${pointOf(argument)}`;
    });
    const compiled = compileText(fn, renamed, scope, text);
    if (compiled.length !== 1 || compiled[0].kind !== 'eq') {
      throw new RangeError(`${fn}: "${text}" must be one equation`);
    }
    if (isEquation[i]) {
      equations.push(compiled[0]);
      return;
    }
    conditions.push(compiled[0]);
    const { lhs, rhs } = compiled[0].relation!;
    if (uses[i].length === 1) {
      const [{ name, order, argument }] = uses[i];
      const point = pointOf(argument);
      const id = `${token(name, order)}_p${point}`;
      if (lhs === id || rhs === id) {
        const value: unknown = evaluate(lhs === id ? rhs : lhs, { ...scope });
        direct.push({ name, order, point, value });
      }
    }
  });
  if (points.length > 2) {
    throw new RangeError(`${fn}: the conditions stand at more than two points`);
  }
  const atEnd = points.findIndex((p) => Math.abs(p - end) <= 1e-12 * Math.max(1, Math.abs(end)));
  if (points.length === 2 && atEnd < 0) {
    throw new RangeError(`${fn}: one of the two condition points must be the end "to"`);
  }
  let begin = points.find((_, i) => i !== atEnd);
  if (begin === undefined) {
    if (from === undefined) {
      throw new RangeError(`${fn}: every condition stands at "to", so give the other end "from"`);
    }
    begin = time(from, 'from');
  } else if (from !== undefined && Math.abs(time(from, 'from') - begin) > 1e-12 * Math.abs(begin)) {
    throw new RangeError(`${fn}: the conditions must stand at the ends of the interval`);
  }
  if (begin === end) throw new RangeError(`${fn}: the interval is empty`);

  // The unit of each function, and of its derivatives.
  const functionUnits = names.map((name): UnitInstance | null => {
    if (units[name] !== undefined) return new Unit(null, units[name]);
    const known = direct
      .filter((d) => d.name === name && isUnitValue(d.value))
      .sort((a, b) => a.order - b.order)[0];
    if (known === undefined) return null;
    const unit = valuelessUnit(known.value as UnitInstance);
    if (known.order === 0 || timeUnit === null) return unit;
    let u: NumericOrUnit = new Unit(1, offsetFreeUnit(unit));
    for (let k = 0; k < known.order && isUnitValue(u); k++) {
      const next = u.multiply(new Unit(1, offsetFreeUnit(timeUnit)));
      u = isUnitValue(next) && !next.hasBase('NONE') ? next : 1;
    }
    return isUnitValue(u) ? valuelessUnit(u) : null;
  });
  const derivativeUnits = names.map((_, i) =>
    Array.from(
      { length: orders[i] + 1 },
      (_v, k): { unit: UnitInstance | null; factor: number } => {
        const base = functionUnits[i];
        if (k === 0) return { unit: base, factor: 1 };
        if (base === null && timeUnit === null) return { unit: null, factor: 1 };
        const scale = derivedUnitScale(
          base === null ? null : offsetFreeUnit(base),
          timeUnit === null ? null : offsetFreeUnit(timeUnit),
          k
        );
        return isUnitValue(scale)
          ? { unit: valuelessUnit(scale), factor: Number(scale.toNumeric(valuelessUnit(scale))) }
          : { unit: null, factor: scale };
      }
    )
  );
  const quantity = (i: number, k: number, v: number): NumericOrUnit => {
    const { unit, factor } = derivativeUnits[i][k];
    return wrapUnit(v * factor, unit);
  };

  // The state holds each function and its derivatives below the order, one after the other.
  const evaluators = equations.map((e) => e.evaluator());
  const highest = (t: number, y: readonly number[]): number[] => {
    const values: SolveBlockValues = { [variable]: wrapUnit(t, timeUnit) };
    names.forEach((name, i) => {
      for (let k = 0; k < orders[i]; k++)
        values[token(name, k)] = quantity(i, k, y[offsets[i] + k]);
    });
    if (!y.every(Number.isFinite)) return names.map(() => Number.NaN);
    return solveLinearIn(fn, 'the highest derivatives', names.length, (h) => {
      names.forEach((name, i) => {
        values[token(name, orders[i])] = quantity(i, orders[i], h[i]);
      });
      return evaluators.flatMap((f) => f(values, {}));
    });
  };
  const slope = (t: number, y: number[]): number[] => {
    const top = highest(t, y);
    return names.flatMap((_, i) => [...y.slice(offsets[i] + 1, offsets[i] + orders[i]), top[i]]);
  };
  const conditionEvaluators = conditions.map((c) => c.evaluator());
  const misfit = (states: readonly (readonly number[])[]): number[] => {
    const values: SolveBlockValues = {};
    states.forEach((y, p) => {
      names.forEach((name, i) => {
        for (let k = 0; k < orders[i]; k++) {
          values[`${token(name, k)}_p${p}`] = quantity(i, k, y[offsets[i] + k]);
        }
      });
    });
    return conditionEvaluators.flatMap((f) => f(values, {}));
  };

  let state: (t: number) => number[];
  const low = Math.min(begin, end);
  const high = Math.max(begin, end);
  if (points.length === 1) {
    if (Object.keys(guess).length > 0) {
      throw new TypeError(`${fn}: a guess needs conditions at both ends`);
    }
    const y0 = solveLinearIn(fn, 'the start values', size, (y) => misfit([y]));
    const [t0, t1] = atEnd === 0 ? [end, begin] : [begin, end];
    const res = solveIvp(slope, [t0, t1], y0, {
      method,
      rtol: Math.max(tol, 1e-13),
      atol: y0.map((v) => tol * 1e-3 * Math.max(1, Math.abs(v))),
      denseOutput: true,
    });
    if (!res.success || res.sol === undefined) throw convergenceError(fn, `${fn}: ${res.message}`);
    const { sol } = res;
    state = (t) => sol.eval(t);
  } else {
    if (options.method !== undefined) {
      throw new TypeError(`${fn}: "method" needs every condition at one end`);
    }
    const [a, b] = [begin, end];
    const atPoint = (p: number, name: string): number | undefined => {
      const i = names.indexOf(name);
      const known = direct.find((d) => d.name === name && d.order === 0 && points[d.point] === p);
      if (known === undefined) return undefined;
      const { value } = known;
      const unit = functionUnits[i];
      if (unit !== null && isUnitValue(value)) return unitToNumber(fn, value, unit, name);
      return typeof value === 'number' ? value : undefined;
    };
    const other = points[1 - atEnd];
    const start = names.map((name, i): ((t: number) => number[]) => {
      const given = Object.hasOwn(guess, name) ? guess[name] : undefined;
      const read = (v: unknown): number => {
        const unit = functionUnits[i];
        if (unit !== null && isUnitValue(v))
          return unitToNumber(fn, v, unit, `the guess of "${name}"`);
        if (typeof v !== 'number' || (unit !== null && v !== 0)) {
          throw new TypeError(`${fn}: the guess of "${name}" must match the unit of the function`);
        }
        return v;
      };
      const rest = new Array<number>(Math.max(orders[i] - 1, 0)).fill(0);
      if (typeof given === 'function') {
        const step = (b - a) * 1e-4;
        const f = (t: number): number => read(given(wrapUnit(t, timeUnit)));
        return (t) => {
          const [l, r] = [Math.max(low, t - Math.abs(step)), Math.min(high, t + Math.abs(step))];
          return [f(t), ...rest.map((_, k) => (k === 0 ? (f(r) - f(l)) / (r - l) : 0))];
        };
      }
      if (given !== undefined) {
        const v = read(given);
        return () => [v, ...rest];
      }
      const [left, right] = [atPoint(other, name), atPoint(points[atEnd], name)];
      const l = left ?? right ?? 0;
      const rise = ((right ?? l) - l) / (b - a);
      return (t) => [l + rise * (t - a), ...rest.map((_, k) => (k === 0 ? rise : 0))];
    });
    const mesh = Array.from({ length: 21 }, (_, i) => (i === 20 ? b : a + ((b - a) * i) / 20));
    const res = bvp4c(
      slope,
      (ya, yb) => misfit(atEnd === 1 ? [ya, yb] : [yb, ya]),
      bvpinit(mesh, (t) => start.flatMap((f) => f(t))),
      { relTol: tol, absTol: tol, maxNodes }
    );
    if (!res.success) throw convergenceError(fn, `${fn}: ${res.message}`);
    state = (t) => res.sol.eval(t);
  }

  const interval = Object.freeze([wrapUnit(low, timeUnit), wrapUnit(high, timeUnit)] as const);
  return names.map((name, i) => {
    const at = (t: NumericOrUnit, order: number): NumericOrUnit => {
      const x = time(t, 'the argument');
      const slack = 1e-12 * Math.max(Math.abs(low), Math.abs(high));
      if (x < low - slack || x > high + slack) {
        throw new RangeError(`${name}: the argument lies outside the interval of the solution`);
      }
      const inside = Math.min(high, Math.max(low, x));
      const y = state(inside);
      return quantity(i, order, order < orders[i] ? y[offsets[i] + order] : highest(inside, y)[i]);
    };
    return Object.assign((t: NumericOrUnit) => at(t, 0), {
      derivative(t: NumericOrUnit, order = 1): NumericOrUnit {
        if (!Number.isInteger(order) || order < 1 || order > orders[i]) {
          throw new RangeError(`${name}: the order must be an integer from 1 to ${orders[i]}`);
        }
        return at(t, order);
      },
      interval,
    });
  });
}

/** The independent variable: the only identifier argument of a derivative that has no value. */
function inferVariable(
  fn: string,
  uses: readonly (readonly Reference[])[],
  scope: Readonly<Record<string, unknown>>
): string {
  const found = new Set(
    uses
      .flat()
      .map((use) => use.argument)
      .filter((a) => /^[A-Za-z_]\w*$/.test(a) && !Object.hasOwn(scope, a))
  );
  if (found.size !== 1) {
    throw new RangeError(`${fn}: name the independent variable with the option "variable"`);
  }
  return [...found][0];
}
