/**
 * Fast real evaluation of canonical expressions.
 *
 * @packageDocumentation
 */

import { bigRatToNumber } from '../../../../functions/src/typed/algebra/expr-ast.js';
import { type Sx, sxFreeSymbols, sxRational } from './sx.js';
import { evaluateSx } from './sx-text.js';

/** A compiled expression: a function of the values of its symbols, in the order of `names`. */
export type CompiledSx = (values: ArrayLike<number>) => number;

const REAL: Readonly<Record<string, (x: number) => number>> = {
  exp: Math.exp,
  log: Math.log,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  asinh: Math.asinh,
  acosh: Math.acosh,
  atanh: Math.atanh,
  abs: Math.abs,
  sign: Math.sign,
  floor: Math.floor,
  ceil: Math.ceil,
  cbrt: Math.cbrt,
};

/**
 * Compile `e` into a function of the values of `names`. A value that is not real is `NaN`.
 *
 * @throws RangeError when `e` holds a symbol that is not in `names`
 */
export function compileSx(e: Sx, names: readonly string[], caller: string): CompiledSx {
  for (const s of sxFreeSymbols(e)) {
    if (s !== 'pi' && !names.includes(s)) throw new RangeError(`${caller}: ${s} has no value`);
  }
  const build = (n: Sx): CompiledSx => {
    switch (n.kind) {
      case 'num': {
        const v = bigRatToNumber(n.value);
        return () => v;
      }
      case 'sym': {
        if (n.name === 'pi') return () => Math.PI;
        const i = names.indexOf(n.name);
        return (values) => values[i];
      }
      case 'add': {
        const parts = n.terms.map(build);
        return (values) => {
          let sum = 0;
          for (const p of parts) sum += p(values);
          return sum;
        };
      }
      case 'mul': {
        const parts = n.factors.map(build);
        return (values) => {
          let product = 1;
          for (const p of parts) product *= p(values);
          return product;
        };
      }
      case 'pow': {
        const base = build(n.base);
        const r = sxRational(n.exp);
        if (r !== null && r.den === 1n) {
          const k = Number(r.num);
          if (k === 2) {
            return (values) => {
              const b = base(values);
              return b * b;
            };
          }
          if (k === -1) return (values) => 1 / base(values);
          return (values) => base(values) ** k;
        }
        if (r !== null && r.den === 2n && r.num === 1n) return (values) => Math.sqrt(base(values));
        const exp = build(n.exp);
        return (values) => base(values) ** exp(values);
      }
      case 'call': {
        const f = n.args.length === 1 && Object.hasOwn(REAL, n.fn) ? REAL[n.fn] : undefined;
        if (f !== undefined) {
          const u = build(n.args[0]);
          return (values) => f(u(values));
        }
        const used = [...sxFreeSymbols(n)].filter((s) => s !== 'pi');
        const at = used.map((s) => names.indexOf(s));
        return (values) => {
          const scope: Record<string, number> = {};
          used.forEach((s, k) => (scope[s] = values[at[k]]));
          const v = evaluateSx(n, scope);
          return Math.abs(v.im) <= 1e-13 * Math.max(1, v.m) ? v.re : NaN;
        };
      }
    }
  };
  return build(e);
}
