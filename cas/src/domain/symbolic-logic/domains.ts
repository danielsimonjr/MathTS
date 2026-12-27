/**
 * Symbolic mathematical domains (`Integers`, `GaussianIntegers`, `Algebraics`)
 * and domain membership tests (`inDomain`, `symIn`).
 *
 * Implements Issue #1624 rows 23 (`Algebraics`), 55 (`GaussianIntegers`),
 * 63 (`in` → `inDomain` / `symIn`), and 64 (`Integers`).
 *
 * Note: `in` is a JavaScript reserved keyword and cannot be exported as a
 * top-level identifier; use `inDomain` or its alias `symIn`.
 *
 * @packageDocumentation
 */

import {
  isBigNumber,
  isComplex,
  isFraction,
  type BigNumber,
  type Complex,
  type Fraction,
} from '@danielsimonjr/mathts-core';
import { isSymValue, type SymValue } from '../../../../functions/src/shared/sym-brand.js';
import { variables } from '../../../../functions/src/typed/algebra.js';
import { getAssumptionBounds, hasAssumption } from '../symbolic-core/assumptions.js';
import { casSimplify } from '../symbolic-core/batch.js';
import { type AstNode, callName, operatorName, parseTree } from '../symbolic-core/syntax-tree.js';
import { SymExpr } from '../symbolic-toolbox/sym-core.js';

/** Accepted value types for domain membership testing. */
export type DomainValue = string | number | bigint | Fraction | BigNumber | Complex | SymValue;

/** Canonical descriptor for a symbolic mathematical domain. */
export interface SymbolicDomain {
  /** Machine-readable domain name (Wolfram / MATLAB convention). */
  readonly name: string;
  /** Standard mathematical blackboard symbol (e.g. `ℤ`, `ℤ[i]`, `ℚ̄`). */
  readonly symbol: string;
  /** Test whether a concrete or assumption-constrained value belongs to this domain. */
  contains(value: DomainValue): boolean;
}

/** Built-in string domain aliases accepted by {@link inDomain} and {@link symIn}. */
export type DomainName =
  | 'Integers'
  | 'GaussianIntegers'
  | 'Algebraics'
  | 'Rationals'
  | 'Reals'
  | 'Complexes'
  | 'PositiveReals'
  | 'Booleans'
  | 'integer'
  | 'gaussianInteger'
  | 'algebraic'
  | 'rational'
  | 'real'
  | 'complex'
  | 'positive'
  | 'negative'
  | 'nonnegative'
  | 'nonpositive'
  | 'even'
  | 'odd';

const TRANSCENDENTAL_CONSTANTS = new Set([
  'pi',
  'PI',
  'e',
  'E',
  'euler',
  'EulerGamma',
  'gamma',
  'Catalan',
  'LN2',
  'LN10',
  'LOG2E',
  'LOG10E',
]);

const KNOWN_CONSTANTS = new Set([
  ...TRANSCENDENTAL_CONSTANTS,
  'i',
  'I',
  'phi',
  'SQRT2',
  'SQRT1_2',
  'Infinity',
  'Inf',
  'NaN',
]);

/** Exact Gaussian rational `re + im*i` with BigInt numerators and common denominator. */
interface GaussRat {
  reNum: bigint;
  reDen: bigint;
  imNum: bigint;
  imDen: bigint;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

function normRat(n: bigint, d: bigint): [bigint, bigint] {
  if (d === 0n) throw new RangeError('Division by zero');
  const sign = d < 0n ? -1n : 1n;
  const g = gcdBig(n, d);
  return [(sign * n) / g, (sign * d) / g];
}

function gr(reNum: bigint, reDen = 1n, imNum = 0n, imDen = 1n): GaussRat {
  const [rn, rd] = normRat(reNum, reDen);
  const [in_, id] = normRat(imNum, imDen);
  return { reNum: rn, reDen: rd, imNum: in_, imDen: id };
}

function grAdd(a: GaussRat, b: GaussRat): GaussRat {
  return gr(
    a.reNum * b.reDen + b.reNum * a.reDen,
    a.reDen * b.reDen,
    a.imNum * b.imDen + b.imNum * a.imDen,
    a.imDen * b.imDen
  );
}

function grSub(a: GaussRat, b: GaussRat): GaussRat {
  return gr(
    a.reNum * b.reDen - b.reNum * a.reDen,
    a.reDen * b.reDen,
    a.imNum * b.imDen - b.imNum * a.imDen,
    a.imDen * b.imDen
  );
}

function grMul(a: GaussRat, b: GaussRat): GaussRat {
  // (ar + ai*i)(br + bi*i) = (ar*br - ai*bi) + (ar*bi + ai*br)*i
  const r1n = a.reNum * b.reNum;
  const r1d = a.reDen * b.reDen;
  const r2n = a.imNum * b.imNum;
  const r2d = a.imDen * b.imDen;
  const i1n = a.reNum * b.imNum;
  const i1d = a.reDen * b.imDen;
  const i2n = a.imNum * b.reNum;
  const i2d = a.imDen * b.reDen;
  return gr(r1n * r2d - r2n * r1d, r1d * r2d, i1n * i2d + i2n * i1d, i1d * i2d);
}

function grDiv(a: GaussRat, b: GaussRat): GaussRat | null {
  // |b|^2 = br^2 + bi^2
  const n1n = b.reNum * b.reNum;
  const n1d = b.reDen * b.reDen;
  const n2n = b.imNum * b.imNum;
  const n2d = b.imDen * b.imDen;
  const [normN, normD] = normRat(n1n * n2d + n2n * n1d, n1d * n2d);
  if (normN === 0n) return null;
  const conjB: GaussRat = { reNum: b.reNum, reDen: b.reDen, imNum: -b.imNum, imDen: b.imDen };
  const prod = grMul(a, conjB);
  return gr(prod.reNum * normD, prod.reDen * normN, prod.imNum * normD, prod.imDen * normN);
}

function grPow(base: GaussRat, exp: number): GaussRat | null {
  if (!Number.isInteger(exp) || Math.abs(exp) > 200) return null;
  if (exp === 0) return gr(1n);
  if (exp < 0) {
    const inv = grDiv(gr(1n), base);
    return inv ? grPow(inv, -exp) : null;
  }
  let acc = gr(1n);
  let b = base;
  let e = exp;
  while (e > 0) {
    if ((e & 1) === 1) acc = grMul(acc, b);
    e >>= 1;
    if (e > 0) b = grMul(b, b);
  }
  return acc;
}

function parseNumericLiteralToRat(text: string): [bigint, bigint] | null {
  const s = text.trim();
  if (/^[+-]?\d+$/.test(s)) return [BigInt(s), 1n];
  const dec = s.match(/^([+-]?)(\d+)\.(\d+)$/);
  if (dec) {
    const sign = dec[1] === '-' ? -1n : 1n;
    const digits = BigInt(dec[2] + dec[3]);
    const den = 10n ** BigInt(dec[3].length);
    return normRat(sign * digits, den);
  }
  return null;
}

/**
 * Evaluate a constant AST node exactly in `ℚ(i)` if possible.
 */
function evalGaussRatAst(node: AstNode): GaussRat | null {
  if (node.type === 'ParenthesisNode' && node.content) return evalGaussRatAst(node.content);
  if (node.type === 'ConstantNode') {
    const raw = String(node.value);
    const r = parseNumericLiteralToRat(raw);
    return r ? gr(r[0], r[1]) : null;
  }
  if (node.type === 'SymbolNode') {
    if (node.name === 'i' || node.name === 'I') return gr(0n, 1n, 1n, 1n);
    return null;
  }
  if (node.type === 'OperatorNode') {
    const op = operatorName(node);
    const args = node.args ?? [];
    if (args.length === 1) {
      const a = evalGaussRatAst(args[0]);
      if (!a) return null;
      if (op === 'unaryMinus') return gr(-a.reNum, a.reDen, -a.imNum, a.imDen);
      if (op === 'unaryPlus') return a;
      return null;
    }
    if (args.length === 2) {
      const a = evalGaussRatAst(args[0]);
      const b = evalGaussRatAst(args[1]);
      if (!a || !b) return null;
      if (op === 'add') return grAdd(a, b);
      if (op === 'subtract') return grSub(a, b);
      if (op === 'multiply') return grMul(a, b);
      if (op === 'divide') return grDiv(a, b);
      if (op === 'pow' && b.imNum === 0n && b.reDen === 1n) {
        const e = Number(b.reNum);
        return grPow(a, e);
      }
    }
  }
  if (node.type === 'FunctionNode') {
    const fn = callName(node);
    const args = node.args ?? [];
    if (args.length === 1) {
      const a = evalGaussRatAst(args[0]);
      if (!a) return null;
      if (fn === 'conj') return gr(a.reNum, a.reDen, -a.imNum, a.imDen);
      if (fn === 're') return gr(a.reNum, a.reDen);
      if (fn === 'im') return gr(a.imNum, a.imDen);
      if (fn === 'abs' && a.imNum === 0n) {
        return gr(a.reNum < 0n ? -a.reNum : a.reNum, a.reDen);
      }
    }
  }
  return null;
}

/** Test whether an AST represents a rational multiple of `pi` (for Niven's theorem / roots of unity). */
function isRationalMultipleOfPi(node: AstNode): boolean {
  if (node.type === 'ParenthesisNode' && node.content) return isRationalMultipleOfPi(node.content);
  if (node.type === 'SymbolNode') return node.name === 'pi' || node.name === 'PI';
  if (node.type === 'ConstantNode') return Number(node.value) === 0;
  if (node.type === 'OperatorNode') {
    const op = operatorName(node);
    const args = node.args ?? [];
    if (args.length === 1 && (op === 'unaryMinus' || op === 'unaryPlus')) {
      return isRationalMultipleOfPi(args[0]);
    }
    if (args.length === 2) {
      if (op === 'add' || op === 'subtract') {
        return isRationalMultipleOfPi(args[0]) && isRationalMultipleOfPi(args[1]);
      }
      if (op === 'multiply') {
        const lRat = evalGaussRatAst(args[0]);
        const rRat = evalGaussRatAst(args[1]);
        if (lRat && lRat.imNum === 0n && isRationalMultipleOfPi(args[1])) return true;
        if (rRat && rRat.imNum === 0n && isRationalMultipleOfPi(args[0])) return true;
      }
      if (op === 'divide') {
        const rRat = evalGaussRatAst(args[1]);
        if (rRat && rRat.imNum === 0n && rRat.reNum !== 0n && isRationalMultipleOfPi(args[0])) {
          return true;
        }
      }
    }
  }
  return false;
}

/** Test whether an AST represents a rational multiple of `i*pi` (for `exp(r*i*pi)` = root of unity). */
function isRationalMultipleOfIPi(node: AstNode): boolean {
  if (node.type === 'ParenthesisNode' && node.content) return isRationalMultipleOfIPi(node.content);
  if (node.type === 'ConstantNode') return Number(node.value) === 0;
  if (node.type === 'OperatorNode') {
    const op = operatorName(node);
    const args = node.args ?? [];
    if (args.length === 1 && (op === 'unaryMinus' || op === 'unaryPlus')) {
      return isRationalMultipleOfIPi(args[0]);
    }
    if (args.length === 2) {
      if (op === 'add' || op === 'subtract') {
        return isRationalMultipleOfIPi(args[0]) && isRationalMultipleOfIPi(args[1]);
      }
      if (op === 'multiply') {
        const lRat = evalGaussRatAst(args[0]);
        const rRat = evalGaussRatAst(args[1]);
        if (lRat && lRat.reNum === 0n && lRat.imNum !== 0n && isRationalMultipleOfPi(args[1])) {
          return true;
        }
        if (rRat && rRat.reNum === 0n && rRat.imNum !== 0n && isRationalMultipleOfPi(args[0])) {
          return true;
        }
        if (lRat && lRat.imNum === 0n && isRationalMultipleOfIPi(args[1])) return true;
        if (rRat && rRat.imNum === 0n && isRationalMultipleOfIPi(args[0])) return true;
      }
      if (op === 'divide') {
        const rRat = evalGaussRatAst(args[1]);
        if (rRat && rRat.imNum === 0n && rRat.reNum !== 0n && isRationalMultipleOfIPi(args[0])) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Three-valued algebraic classification of an AST node:
 * - `'algebraic'` — proven algebraic over `ℚ`
 * - `'transcendental'` — proven transcendental (or non-finite)
 * - `'unknown'` — depends on unconstrained symbols or undecidable form
 */
function classifyAlgebraicAst(node: AstNode): 'algebraic' | 'transcendental' | 'unknown' {
  if (node.type === 'ParenthesisNode' && node.content) return classifyAlgebraicAst(node.content);
  if (node.type === 'ConstantNode') {
    const v = Number(node.value);
    return Number.isFinite(v) ? 'algebraic' : 'transcendental';
  }
  if (node.type === 'SymbolNode') {
    const name = node.name ?? '';
    if (name === 'i' || name === 'I' || name === 'phi' || name === 'SQRT2' || name === 'SQRT1_2') {
      return 'algebraic';
    }
    if (name === 'Infinity' || name === 'Inf' || name === 'NaN') return 'transcendental';
    if (TRANSCENDENTAL_CONSTANTS.has(name)) return 'transcendental';
    if (hasAssumption(name, 'integer') || hasAssumption(name, 'rational')) return 'algebraic';
    return 'unknown';
  }
  if (node.type === 'OperatorNode') {
    const op = operatorName(node);
    const args = node.args ?? [];
    if (args.length === 1) {
      if (op === 'unaryMinus' || op === 'unaryPlus') return classifyAlgebraicAst(args[0]);
      return 'unknown';
    }
    if (args.length === 2) {
      const l = classifyAlgebraicAst(args[0]);
      const r = classifyAlgebraicAst(args[1]);
      if (op === 'add' || op === 'subtract') {
        if (l === 'algebraic' && r === 'algebraic') return 'algebraic';
        if (
          (l === 'transcendental' && r === 'algebraic') ||
          (l === 'algebraic' && r === 'transcendental')
        ) {
          return 'transcendental';
        }
        return 'unknown';
      }
      if (op === 'multiply') {
        const lv = evalGaussRatAst(args[0]);
        const rv = evalGaussRatAst(args[1]);
        if (
          (lv && lv.reNum === 0n && lv.imNum === 0n) ||
          (rv && rv.reNum === 0n && rv.imNum === 0n)
        ) {
          return 'algebraic';
        }
        if (l === 'algebraic' && r === 'algebraic') return 'algebraic';
        if (
          (l === 'transcendental' && r === 'algebraic') ||
          (l === 'algebraic' && r === 'transcendental')
        ) {
          return 'transcendental';
        }
        return 'unknown';
      }
      if (op === 'divide') {
        const rv = evalGaussRatAst(args[1]);
        if (rv && rv.reNum === 0n && rv.imNum === 0n) return 'transcendental';
        if (l === 'algebraic' && r === 'algebraic') return 'algebraic';
        if (
          (l === 'transcendental' && r === 'algebraic') ||
          (l === 'algebraic' && r === 'transcendental')
        ) {
          return 'transcendental';
        }
        return 'unknown';
      }
      if (op === 'pow') {
        const baseGr = evalGaussRatAst(args[0]);
        const expGr = evalGaussRatAst(args[1]);
        // 0^positive or anything^0 = 1 (algebraic)
        if (expGr && expGr.reNum === 0n && expGr.imNum === 0n) return 'algebraic';
        if (l === 'algebraic' && expGr && expGr.imNum === 0n) {
          // Algebraic base to rational exponent -> algebraic (provided nonzero if negative exp)
          if (baseGr && baseGr.reNum === 0n && baseGr.imNum === 0n && expGr.reNum < 0n) {
            return 'transcendental';
          }
          return 'algebraic';
        }
        // Gelfond-Schneider: algebraic base (!= 0, 1) to irrational algebraic exponent -> transcendental
        if (l === 'algebraic' && r === 'algebraic' && !expGr) {
          const isZeroOrOne =
            baseGr !== null &&
            baseGr.imNum === 0n &&
            baseGr.reDen === 1n &&
            (baseGr.reNum === 0n || baseGr.reNum === 1n);
          if (!isZeroOrOne) return 'transcendental';
          return 'algebraic';
        }
        // e^(r*i*pi) is a root of unity (algebraic); e^(nonzero algebraic) is transcendental
        if (args[0].type === 'SymbolNode' && (args[0].name === 'e' || args[0].name === 'E')) {
          if (isRationalMultipleOfIPi(args[1])) return 'algebraic';
          if (r === 'algebraic') return 'transcendental';
        }
        if (l === 'transcendental' && expGr && expGr.imNum === 0n && expGr.reNum !== 0n) {
          return 'transcendental';
        }
        return 'unknown';
      }
    }
  }
  if (node.type === 'FunctionNode') {
    const fn = callName(node);
    const args = node.args ?? [];
    if (args.length === 1) {
      const arg = args[0];
      const cls = classifyAlgebraicAst(arg);
      if (
        fn === 'sqrt' ||
        fn === 'cbrt' ||
        fn === 'abs' ||
        fn === 're' ||
        fn === 'im' ||
        fn === 'conj'
      ) {
        return cls === 'algebraic' ? 'algebraic' : 'unknown';
      }
      if (fn === 'exp') {
        const v = evalGaussRatAst(arg);
        if (v && v.reNum === 0n && v.imNum === 0n) return 'algebraic';
        if (isRationalMultipleOfIPi(arg)) return 'algebraic';
        // Lindemann-Weierstrass: exp(a) for nonzero algebraic a is transcendental
        if (cls === 'algebraic') return 'transcendental';
        return 'unknown';
      }
      if (fn === 'log' || fn === 'ln') {
        const v = evalGaussRatAst(arg);
        if (v && v.imNum === 0n && v.reDen === 1n && v.reNum === 1n) return 'algebraic';
        if (cls === 'algebraic') return 'transcendental';
        return 'unknown';
      }
      if (fn === 'sin' || fn === 'cos' || fn === 'tan') {
        const v = evalGaussRatAst(arg);
        if (v && v.reNum === 0n && v.imNum === 0n) return 'algebraic';
        if (isRationalMultipleOfPi(arg)) return 'algebraic';
        if (cls === 'algebraic') return 'transcendental';
        return 'unknown';
      }
      if (fn === 'sinh' || fn === 'cosh' || fn === 'tanh') {
        const v = evalGaussRatAst(arg);
        if (v && v.reNum === 0n && v.imNum === 0n) return 'algebraic';
        if (isRationalMultipleOfIPi(arg)) return 'algebraic';
        if (cls === 'algebraic') return 'transcendental';
        return 'unknown';
      }
    }
    if (fn === 'nthRoot' && args.length === 2) {
      const deg = evalGaussRatAst(args[1]);
      if (
        classifyAlgebraicAst(args[0]) === 'algebraic' &&
        deg &&
        deg.imNum === 0n &&
        deg.reDen === 1n &&
        deg.reNum !== 0n
      ) {
        return 'algebraic';
      }
    }
  }
  return 'unknown';
}

/** Check if an AST built over integer-assumed variables always evaluates to an integer. */
function isIntegerAst(node: AstNode): boolean {
  if (node.type === 'ParenthesisNode' && node.content) return isIntegerAst(node.content);
  if (node.type === 'ConstantNode') {
    const r = parseNumericLiteralToRat(String(node.value));
    return r !== null && r[1] === 1n;
  }
  if (node.type === 'SymbolNode') {
    return hasAssumption(node.name ?? '', 'integer');
  }
  if (node.type === 'OperatorNode') {
    const op = operatorName(node);
    const args = node.args ?? [];
    if (args.length === 1 && (op === 'unaryMinus' || op === 'unaryPlus')) {
      return isIntegerAst(args[0]);
    }
    if (args.length === 2) {
      if (op === 'add' || op === 'subtract' || op === 'multiply') {
        return isIntegerAst(args[0]) && isIntegerAst(args[1]);
      }
      if (op === 'pow') {
        const expGr = evalGaussRatAst(args[1]);
        if (
          isIntegerAst(args[0]) &&
          expGr &&
          expGr.imNum === 0n &&
          expGr.reDen === 1n &&
          expGr.reNum >= 0n
        ) {
          return true;
        }
      }
    }
  }
  return false;
}

/** Check if an AST built over integer-assumed variables and `i` always evaluates to a Gaussian integer. */
function isGaussianIntegerAst(node: AstNode): boolean {
  if (node.type === 'ParenthesisNode' && node.content) return isGaussianIntegerAst(node.content);
  if (node.type === 'ConstantNode') {
    const r = parseNumericLiteralToRat(String(node.value));
    return r !== null && r[1] === 1n;
  }
  if (node.type === 'SymbolNode') {
    const name = node.name ?? '';
    return name === 'i' || name === 'I' || hasAssumption(name, 'integer');
  }
  if (node.type === 'OperatorNode') {
    const op = operatorName(node);
    const args = node.args ?? [];
    if (args.length === 1 && (op === 'unaryMinus' || op === 'unaryPlus')) {
      return isGaussianIntegerAst(args[0]);
    }
    if (args.length === 2) {
      if (op === 'add' || op === 'subtract' || op === 'multiply') {
        return isGaussianIntegerAst(args[0]) && isGaussianIntegerAst(args[1]);
      }
      if (op === 'pow') {
        const expGr = evalGaussRatAst(args[1]);
        if (
          isGaussianIntegerAst(args[0]) &&
          expGr &&
          expGr.imNum === 0n &&
          expGr.reDen === 1n &&
          expGr.reNum >= 0n
        ) {
          return true;
        }
      }
    }
  }
  return false;
}

/** Check if an AST built over real-assumed variables always evaluates to a real number. */
function isRealAst(node: AstNode): boolean {
  if (node.type === 'ParenthesisNode' && node.content) return isRealAst(node.content);
  if (node.type === 'ConstantNode') return Number.isFinite(Number(node.value));
  if (node.type === 'SymbolNode') {
    const name = node.name ?? '';
    if (name === 'i' || name === 'I' || name === 'Infinity' || name === 'Inf' || name === 'NaN') {
      return false;
    }
    if (KNOWN_CONSTANTS.has(name)) return true;
    return hasAssumption(name, 'real');
  }
  if (node.type === 'OperatorNode') {
    const op = operatorName(node);
    const args = node.args ?? [];
    if (args.length === 1) return isRealAst(args[0]);
    if (args.length === 2) {
      if (op === 'add' || op === 'subtract' || op === 'multiply' || op === 'divide') {
        return isRealAst(args[0]) && isRealAst(args[1]);
      }
      if (op === 'pow') {
        const expGr = evalGaussRatAst(args[1]);
        if (isRealAst(args[0]) && expGr && expGr.imNum === 0n && expGr.reDen === 1n) return true;
      }
    }
  }
  if (node.type === 'FunctionNode') {
    const fn = callName(node);
    const args = node.args ?? [];
    if (
      args.length === 1 &&
      (fn === 'sin' ||
        fn === 'cos' ||
        fn === 'exp' ||
        fn === 'sinh' ||
        fn === 'cosh' ||
        fn === 'atan')
    ) {
      return isRealAst(args[0]);
    }
    if (args.length === 1 && (fn === 'abs' || fn === 're' || fn === 'im')) {
      return true;
    }
  }
  return false;
}

function normalizeTextValue(value: string | SymValue): string {
  const raw = typeof value === 'string' ? value.trim() : value.expr.trim();
  if (raw === '') throw new TypeError('Domain test: expression string must not be empty');
  try {
    return casSimplify(raw);
  } catch {
    return raw;
  }
}

function containsInteger(value: DomainValue): boolean {
  if (typeof value === 'number') return Number.isInteger(value);
  if (typeof value === 'bigint') return true;
  if (isFraction(value)) return value.denominator === 1n;
  if (isBigNumber(value)) return value.isFinite() && value.isInteger();
  if (isComplex(value)) return value.im === 0 && Number.isInteger(value.re);
  if (typeof value === 'string' || isSymValue(value)) {
    const text = normalizeTextValue(value);
    const ast = parseTree(text);
    if (!ast) return false;
    const exact = evalGaussRatAst(ast);
    if (exact) return exact.imNum === 0n && exact.reDen === 1n;
    return isIntegerAst(ast);
  }
  throw new TypeError('Integers.contains: unsupported value type');
}

function containsGaussianInteger(value: DomainValue): boolean {
  if (typeof value === 'number') return Number.isInteger(value);
  if (typeof value === 'bigint') return true;
  if (isFraction(value)) return value.denominator === 1n;
  if (isBigNumber(value)) return value.isFinite() && value.isInteger();
  if (isComplex(value)) return Number.isInteger(value.re) && Number.isInteger(value.im);
  if (typeof value === 'string' || isSymValue(value)) {
    const text = normalizeTextValue(value);
    const ast = parseTree(text);
    if (!ast) return false;
    const exact = evalGaussRatAst(ast);
    if (exact) return exact.reDen === 1n && exact.imDen === 1n;
    return isGaussianIntegerAst(ast);
  }
  throw new TypeError('GaussianIntegers.contains: unsupported value type');
}

function containsAlgebraic(value: DomainValue): boolean {
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'bigint') return true;
  if (isFraction(value)) return true;
  if (isBigNumber(value)) return value.isFinite();
  if (isComplex(value)) return Number.isFinite(value.re) && Number.isFinite(value.im);
  if (typeof value === 'string' || isSymValue(value)) {
    const text = normalizeTextValue(value);
    const ast = parseTree(text);
    if (!ast) return false;
    const exact = evalGaussRatAst(ast);
    if (exact) return true;
    return classifyAlgebraicAst(ast) === 'algebraic';
  }
  throw new TypeError('Algebraics.contains: unsupported value type');
}

/**
 * The symbolic domain of rational integers $\mathbb{Z}$ (Wolfram `Integers`).
 *
 * Can be passed to {@link inDomain}, {@link symIn}, `FindInstance`, `Exists`,
 * and `ForAll`, or queried directly via `Integers.contains(value)`.
 */
export const Integers: SymbolicDomain = Object.freeze({
  name: 'Integers',
  symbol: 'ℤ',
  contains: containsInteger,
});

/**
 * The symbolic domain of Gaussian integers $\mathbb{Z}[i]$ (Wolfram `GaussianIntegers`).
 *
 * Recognizes elements of the form $a + b i$ with $a, b \in \mathbb{Z}$,
 * including `Complex`, integer literals, `Fraction`s with denominator 1, and
 * symbolic expressions built from integers and `i`.
 */
export const GaussianIntegers: SymbolicDomain = Object.freeze({
  name: 'GaussianIntegers',
  symbol: 'ℤ[i]',
  contains: containsGaussianInteger,
});

/**
 * The symbolic domain of algebraic numbers $\overline{\mathbb{Q}}$ (Wolfram `Algebraics`).
 *
 * Recognizes rational numbers, Gaussian rationals, radicals (`sqrt(2)`,
 * `cbrt(5)`, `nthRoot(3, 4)`), rational roots of unity (`exp(i*pi/3)`,
 * `cos(pi/5)`), and rejects known transcendentals (`pi`, `e`, `exp(1)`,
 * `log(2)`, `sin(1)`, `2^sqrt(2)`).
 */
export const Algebraics: SymbolicDomain = Object.freeze({
  name: 'Algebraics',
  symbol: 'ℚ̄',
  contains: containsAlgebraic,
});

/** Membership in a domain by the rules of {@link inDomain}; false when it cannot be decided. */
const decided =
  (domain: DomainName) =>
  (value: DomainValue): boolean =>
    checkScalarAgainstDomain(value, domain) === true;

/**
 * The symbolic domain of real numbers (Wolfram `Reals`).
 *
 * Can be passed to {@link inDomain}, `Resolve`, `FindInstance`, `Exists` and `ForAll`. A text with
 * symbols is a member when the assumptions on its symbols make it real.
 *
 * @example
 * Reals.contains('sqrt(2)') // => true
 * Reals.contains('2 + i')   // => false
 */
export const Reals: SymbolicDomain = /* @__PURE__ */ Object.freeze({
  name: 'Reals',
  symbol: 'ℝ',
  contains: decided('Reals'),
});

/**
 * The symbolic domain of complex numbers (Wolfram `Complexes`): every finite number and every
 * expression of numbers.
 *
 * @example
 * Complexes.contains('2 + i')   // => true
 * Complexes.contains(Infinity)  // => false
 */
export const Complexes: SymbolicDomain = /* @__PURE__ */ Object.freeze({
  name: 'Complexes',
  symbol: 'ℂ',
  contains: decided('Complexes'),
});

function isSymbolicDomain(value: unknown): value is SymbolicDomain {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as SymbolicDomain).name === 'string' &&
    typeof (value as SymbolicDomain).contains === 'function'
  );
}

function canonicalDomainName(domain: SymbolicDomain | DomainName): string {
  if (isSymbolicDomain(domain)) return domain.name;
  const key = domain.trim();
  const map: Record<string, string> = {
    Integers: 'Integers',
    integer: 'Integers',
    GaussianIntegers: 'GaussianIntegers',
    gaussianInteger: 'GaussianIntegers',
    Algebraics: 'Algebraics',
    algebraic: 'Algebraics',
    Rationals: 'Rationals',
    rational: 'Rationals',
    Reals: 'Reals',
    real: 'Reals',
    Complexes: 'Complexes',
    complex: 'Complexes',
    PositiveReals: 'PositiveReals',
    positive: 'PositiveReals',
    negative: 'negative',
    nonnegative: 'nonnegative',
    nonpositive: 'nonpositive',
    even: 'even',
    odd: 'odd',
    Booleans: 'Booleans',
  };
  const resolved = map[key];
  if (!resolved) {
    throw new TypeError(`inDomain: unknown domain '${domain}'`);
  }
  return resolved;
}

function extractFreeVars(expr: string): string[] {
  try {
    return variables(expr).filter((v) => !KNOWN_CONSTANTS.has(v));
  } catch {
    return [];
  }
}

function checkScalarAgainstDomain(value: DomainValue, canonical: string): boolean | null {
  if (canonical === 'Integers') {
    if (typeof value === 'string' || isSymValue(value)) {
      const text = normalizeTextValue(value);
      const vars = extractFreeVars(text);
      if (vars.length === 0) return containsInteger(text);
      if (containsInteger(text)) return true;
      return null;
    }
    return containsInteger(value);
  }
  if (canonical === 'GaussianIntegers') {
    if (typeof value === 'string' || isSymValue(value)) {
      const text = normalizeTextValue(value);
      const vars = extractFreeVars(text);
      if (vars.length === 0) return containsGaussianInteger(text);
      if (containsGaussianInteger(text)) return true;
      return null;
    }
    return containsGaussianInteger(value);
  }
  if (canonical === 'Algebraics') {
    if (typeof value === 'string' || isSymValue(value)) {
      const text = normalizeTextValue(value);
      const ast = parseTree(text);
      if (!ast) return null;
      const cls = classifyAlgebraicAst(ast);
      if (cls === 'algebraic') return true;
      if (cls === 'transcendental') return false;
      return null;
    }
    return containsAlgebraic(value);
  }
  if (canonical === 'Rationals') {
    if (typeof value === 'number') return Number.isFinite(value);
    if (typeof value === 'bigint' || isFraction(value)) return true;
    if (isBigNumber(value)) return value.isFinite();
    if (isComplex(value)) return value.im === 0 && Number.isFinite(value.re);
    const text = normalizeTextValue(value);
    const vars = extractFreeVars(text);
    if (vars.length === 0) {
      const ast = parseTree(text);
      const exact = ast ? evalGaussRatAst(ast) : null;
      if (exact) return exact.imNum === 0n;
      return false;
    }
    if (vars.length === 1 && text === vars[0] && hasAssumption(vars[0], 'rational')) return true;
    return null;
  }
  if (canonical === 'Reals') {
    if (typeof value === 'number') return Number.isFinite(value);
    if (typeof value === 'bigint' || isFraction(value)) return true;
    if (isBigNumber(value)) return value.isFinite();
    if (isComplex(value)) return value.im === 0 && Number.isFinite(value.re);
    const text = normalizeTextValue(value);
    const ast = parseTree(text);
    if (ast) {
      const exact = evalGaussRatAst(ast);
      if (exact) return exact.imNum === 0n;
      if (isRealAst(ast)) return true;
    }
    const vars = extractFreeVars(text);
    if (vars.length === 0) {
      // Check if expression has 'i' directly
      if (/\bi\b/.test(text)) return false;
      return true;
    }
    return null;
  }
  if (canonical === 'Complexes') {
    if (typeof value === 'number') return Number.isFinite(value);
    if (typeof value === 'bigint' || isFraction(value)) return true;
    if (isBigNumber(value)) return value.isFinite();
    if (isComplex(value)) return Number.isFinite(value.re) && Number.isFinite(value.im);
    const text = normalizeTextValue(value);
    if (text === 'Infinity' || text === '-Infinity' || text === 'NaN') return false;
    return true;
  }
  if (canonical === 'PositiveReals') {
    if (typeof value === 'number') return Number.isFinite(value) && value > 0;
    if (typeof value === 'bigint') return value > 0n;
    if (isFraction(value)) return value.numerator > 0n;
    if (isBigNumber(value)) return value.isFinite() && value.toNumber() > 0;
    if (isComplex(value)) return value.im === 0 && Number.isFinite(value.re) && value.re > 0;
    const text = normalizeTextValue(value);
    const ast = parseTree(text);
    const exact = ast ? evalGaussRatAst(ast) : null;
    if (exact) return exact.imNum === 0n && exact.reNum > 0n;
    if (/^[A-Za-z_]\w*$/.test(text)) {
      if (hasAssumption(text, 'positive')) return true;
      if (hasAssumption(text, 'nonpositive') || hasAssumption(text, 'negative')) return false;
      const b = getAssumptionBounds(text);
      if (b && (b.min > 0 || (b.min === 0 && !b.minInclusive))) return true;
      if (b && b.max <= 0) return false;
    }
    return null;
  }
  if (canonical === 'Booleans') {
    if (typeof value === 'string' || isSymValue(value)) {
      const text = (typeof value === 'string' ? value : value.expr).trim();
      if (text === 'true' || text === 'false') return true;
      const vars = extractFreeVars(text);
      if (vars.length === 0) return false;
      return null;
    }
    return false;
  }
  // Named MATLAB assumption properties: negative, nonnegative, nonpositive, even, odd
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return false;
    if (canonical === 'negative') return value < 0;
    if (canonical === 'nonnegative') return value >= 0;
    if (canonical === 'nonpositive') return value <= 0;
    if (canonical === 'even') return Number.isInteger(value) && value % 2 === 0;
    if (canonical === 'odd') return Number.isInteger(value) && Math.abs(value % 2) === 1;
  }
  if (typeof value === 'string' || isSymValue(value)) {
    const text = normalizeTextValue(value);
    const ast = parseTree(text);
    const exact = ast ? evalGaussRatAst(ast) : null;
    if (exact && exact.imNum === 0n) {
      if (canonical === 'negative') return exact.reNum < 0n;
      if (canonical === 'nonnegative') return exact.reNum >= 0n;
      if (canonical === 'nonpositive') return exact.reNum <= 0n;
      if (canonical === 'even') return exact.reDen === 1n && exact.reNum % 2n === 0n;
      if (canonical === 'odd') return exact.reDen === 1n && exact.reNum % 2n !== 0n;
    }
    if (/^[A-Za-z_]\w*$/.test(text)) {
      if (hasAssumption(text, canonical)) return true;
      if (canonical === 'negative' && hasAssumption(text, 'nonnegative')) return false;
      if (canonical === 'nonnegative' && hasAssumption(text, 'negative')) return false;
      if (canonical === 'nonpositive' && hasAssumption(text, 'positive')) return false;
      if (canonical === 'even' && hasAssumption(text, 'odd')) return false;
      if (canonical === 'odd' && hasAssumption(text, 'even')) return false;
    }
  }
  return null;
}

/**
 * Test or represent membership of a value or symbolic expression in a
 * mathematical domain (MATLAB `in(x, set)` / Wolfram `Element[x, dom]`).
 *
 * - For concrete values (numbers, `Fraction`, `BigNumber`, `Complex`, constant
 *   expression strings) or variables whose active `assume(...)` properties
 *   decide membership, returns a `boolean`.
 * - For unconstrained symbolic expressions, returns a symbolic membership
 *   predicate `SymExpr('in(expr, Domain)')` (which can be passed to `isAlways`).
 *
 * @param value - Numeric, complex, or symbolic expression to test
 * @param domain - Domain object (`Integers`, `GaussianIntegers`, `Algebraics`) or domain name string
 * @returns `true`/`false` when decidable, or a symbolic `SymExpr` membership assertion
 * @throws TypeError when `domain` is unknown or `value` has an invalid type
 */
export function inDomain(
  value: DomainValue,
  domain: SymbolicDomain | DomainName
): boolean | SymExpr {
  if (value === null || value === undefined) {
    throw new TypeError('inDomain: value must not be null or undefined');
  }
  if (typeof domain !== 'string' && !isSymbolicDomain(domain)) {
    throw new TypeError('inDomain: domain must be a SymbolicDomain or domain name string');
  }
  const canonical = canonicalDomainName(domain);
  const decided = checkScalarAgainstDomain(value, canonical);
  if (decided !== null) return decided;
  const text =
    typeof value === 'string' ? value.trim() : isSymValue(value) ? value.expr : String(value);
  return new SymExpr(`in(${text}, ${canonical})`);
}

/**
 * Alias of {@link inDomain} corresponding to MATLAB's `in(x, set)` symbolic
 * domain membership function (`in` is a JavaScript reserved word).
 *
 * @param value - Numeric, complex, or symbolic expression to test
 * @param domain - Domain object or domain name string
 * @returns `true`/`false` when decidable, or a symbolic `SymExpr` membership assertion
 */
export function symIn(value: DomainValue, domain: SymbolicDomain | DomainName): boolean | SymExpr {
  return inDomain(value, domain);
}
