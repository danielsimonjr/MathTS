/**
 * Symbolic Meijer G-function and Fox H-function reduction for
 * `@danielsimonjr/mathts-functions` (#1618):
 * - `meijerGReduce` (Mathematica `MeijerGReduce`)
 * - `foxHReduce` (Mathematica `FoxHReduce`)
 *
 * Every Meijer G identity is pinned against SymPy 1.14.0 (`sympy.meijerg`)
 * to machine precision (`< 1e-12`). Fox H generalizes Meijer G with arbitrary
 * scale parameters `(a_i, A_i)` / `(b_j, B_j)` and handles stretched
 * exponentials `exp(-a*x^alpha)` and Mittag-Leffler forms.
 *
 * @packageDocumentation
 */

import {
  type BigRat,
  type Expr,
  bigRat,
  bigRatAdd,
  bigRatDiv,
  bigRatNeg,
  exprContainsSymbol,
  exprVars,
  extractExactRat,
  formatBigRat,
  isOneExpr,
  parseExpr,
  renderExpr,
} from '../../../../functions/src/typed/algebra/expr-ast.js';

/** Orders `(m, n, p, q)` of a Meijer G or Fox H function. */
export interface HypergeometricOrders {
  m: number;
  n: number;
  p: number;
  q: number;
}

/** Canonical Meijer G-function representation `prefactor * MeijerG([[a_1..a_n], [a_{n+1}..a_p]], [[b_1..b_m], [b_{m+1}..b_q]], argument)`. */
export interface MeijerGForm {
  /** Scalar prefactor expression string (e.g. `'1'`, `'sqrt(pi)'`, `'1/sqrt(pi)'`). */
  prefactor: string;
  /** Upper parameter groups `[a_1..a_n, a_{n+1}..a_p]`. */
  a: [string[], string[]];
  /** Lower parameter groups `[b_1..b_m, b_{m+1}..b_q]`. */
  b: [string[], string[]];
  /** Argument expression `z(x)`. */
  argument: string;
  /** Function orders `{ m, n, p, q }`. */
  orders: HypergeometricOrders;
  /** Canonical Mathematica-style string representation. */
  text: string;
}

/** One Fox H-function parameter pair `(param, scale)`. */
export interface FoxHParam {
  /** Shift parameter `a_i` or `b_j`. */
  param: string;
  /** Positive scaling coefficient `A_i` or `B_j` (`'1'` for Meijer G reductions). */
  scale: string;
}

/** Canonical Fox H-function representation `prefactor * FoxH([[(a_1,A_1)..], [(a_{n+1},A_{n+1})..]], [[(b_1,B_1)..], [(b_{m+1},B_{m+1})..]], argument)`. */
export interface FoxHForm {
  /** Scalar prefactor expression string. */
  prefactor: string;
  /** Upper `(param, scale)` groups `[left, right]`. */
  a: [FoxHParam[], FoxHParam[]];
  /** Lower `(param, scale)` groups `[left, right]`. */
  b: [FoxHParam[], FoxHParam[]];
  /** Argument expression `z(x)`. */
  argument: string;
  /** Function orders `{ m, n, p, q }`. */
  orders: HypergeometricOrders;
  /** Canonical Mathematica-style string representation. */
  text: string;
}

// =============================================================================
// Formatting Helpers
// =============================================================================

function formatMeijerG(
  prefactor: string,
  a: [string[], string[]],
  b: [string[], string[]],
  argument: string
): MeijerGForm {
  const m = b[0].length;
  const n = a[0].length;
  const p = a[0].length + a[1].length;
  const q = b[0].length + b[1].length;
  const aStr = `[[${a[0].join(', ')}], [${a[1].join(', ')}]]`;
  const bStr = `[[${b[0].join(', ')}], [${b[1].join(', ')}]]`;
  const core = `MeijerG(${aStr}, ${bStr}, ${argument})`;
  const text = prefactor === '1' ? core : prefactor === '-1' ? `-${core}` : `${prefactor}*${core}`;
  return { prefactor, a, b, argument, orders: { m, n, p, q }, text };
}

function formatFoxH(
  prefactor: string,
  a: [FoxHParam[], FoxHParam[]],
  b: [FoxHParam[], FoxHParam[]],
  argument: string
): FoxHForm {
  const m = b[0].length;
  const n = a[0].length;
  const p = a[0].length + a[1].length;
  const q = b[0].length + b[1].length;
  const fmtList = (list: FoxHParam[]): string =>
    `[${list.map((it) => `[${it.param}, ${it.scale}]`).join(', ')}]`;
  const core = `FoxH([${fmtList(a[0])}, ${fmtList(a[1])}], [${fmtList(b[0])}, ${fmtList(b[1])}], ${argument})`;
  const text = prefactor === '1' ? core : prefactor === '-1' ? `-${core}` : `${prefactor}*${core}`;
  return { prefactor, a, b, argument, orders: { m, n, p, q }, text };
}

/** Shift a parameter string by an exact rational offset (e.g. `shiftParam('1/2', -1/2)` -> `'0'`). */
function shiftParam(param: string, delta: BigRat): string {
  if (delta.num === 0n) return param;
  const ast = parseExpr(param);
  const r = extractExactRat(ast);
  if (r !== null) {
    return formatBigRat(bigRatAdd(r, delta));
  }
  const dStr = formatBigRat(delta);
  return delta.num < 0n ? `${param} - ${dStr.slice(1)}` : `${param} + ${dStr}`;
}

/** Extract `c * x^r` pattern from an AST (`c` independent of `v`, `r` exact rational). */
function matchMonomial(node: Expr, v: string): { coeff: Expr; sign: 1 | -1; exp: BigRat } | null {
  if (node.kind === 'sym' && node.name === v) {
    return {
      coeff: { kind: 'num', value: 1, exact: bigRat(1n, 1n) },
      sign: 1,
      exp: bigRat(1n, 1n),
    };
  }
  if (node.kind === 'neg') {
    const inner = matchMonomial(node.arg, v);
    if (inner === null) return null;
    return { ...inner, sign: inner.sign === 1 ? -1 : 1 };
  }
  if (node.kind === 'pow' && node.base.kind === 'sym' && node.base.name === v) {
    const r = extractExactRat(node.exp);
    if (r !== null && r.num !== 0n) {
      return { coeff: { kind: 'num', value: 1, exact: bigRat(1n, 1n) }, sign: 1, exp: r };
    }
    return null;
  }
  if (node.kind === 'mul') {
    const constFactors: Expr[] = [];
    let mono: { coeff: Expr; sign: 1 | -1; exp: BigRat } | null = null;
    for (const f of node.factors) {
      if (!exprContainsSymbol(f, v)) {
        constFactors.push(f);
      } else {
        const m = matchMonomial(f, v);
        if (m === null || mono !== null) return null;
        mono = m;
      }
    }
    if (mono === null) return null;
    let sign = mono.sign;
    const posFactors: Expr[] = [];
    for (const cf of constFactors) {
      if (cf.kind === 'neg') {
        sign = sign === 1 ? -1 : 1;
        posFactors.push(cf.arg);
      } else if (cf.kind === 'num' && cf.value < 0) {
        sign = sign === 1 ? -1 : 1;
        posFactors.push(
          cf.exact !== undefined
            ? { kind: 'num', value: -cf.value, exact: bigRatNeg(cf.exact) }
            : { kind: 'num', value: -cf.value }
        );
      } else {
        posFactors.push(cf);
      }
    }
    const coeff: Expr =
      posFactors.length === 0
        ? { kind: 'num', value: 1, exact: bigRat(1n, 1n) }
        : posFactors.length === 1
          ? posFactors[0]
          : { kind: 'mul', factors: posFactors };
    return { coeff, sign, exp: mono.exp };
  }
  return null;
}

/** Combine an outer scalar prefactor string with an inner prefactor string. */
function multiplyPrefactors(outer: string, inner: string): string {
  if (outer === '1') return inner;
  if (inner === '1') return outer;
  if (outer === '-1') return inner.startsWith('-') ? inner.slice(1) : `-${inner}`;
  if (inner === '-1') return outer.startsWith('-') ? outer.slice(1) : `-${outer}`;
  return `${outer}*${inner}`;
}

/** Match `(1 + c*v^r)` or `(c*v^r + 1)` or `(1 - c*v^r)` -> `{ sign, argText }`. */
function matchOnePlusArg(node: Expr, v: string): { zExpr: string } | null {
  if (node.kind !== 'add' || node.terms.length !== 2) return null;
  const [t1, t2] = node.terms;
  if (isOneExpr(t1) && exprContainsSymbol(t2, v)) {
    return { zExpr: renderExpr(t2) };
  }
  if (isOneExpr(t2) && exprContainsSymbol(t1, v)) {
    return { zExpr: renderExpr(t1) };
  }
  return null;
}

/** Build `z^2/4` cleanly from argument text `u`. */
function squareOver4(u: Expr): string {
  const s = renderExpr(u);
  const atom = u.kind === 'sym' || u.kind === 'num' ? s : `(${s})`;
  return `${atom}^2/4`;
}

function squareOf(u: Expr): string {
  const s = renderExpr(u);
  const atom = u.kind === 'sym' || u.kind === 'num' ? s : `(${s})`;
  return `${atom}^2`;
}

// =============================================================================
// Row 40: meijerGReduce
// =============================================================================

/**
 * Reduce an elementary or special function expression into its canonical
 * Meijer G-function form (Mathematica `MeijerGReduce[expr, x]`).
 *
 * Supported families (all numerically pinned against `sympy.meijerg` 1.14.0):
 * - Exponentials: `exp(-a*x^r)`, `exp(a*x^r)`
 * - Trigonometric & hyperbolic: `sin(u)`, `cos(u)`, `sinh(u)`, `cosh(u)`
 * - Inverse trig & hyperbolic: `atan(u)`, `asin(u)`, `asinh(u)`, `atanh(u)`
 * - Logarithms & algebraic powers: `log(1 + u)`, `log(1 - u)`, `1/(1 + u)`, `(1 + u)^a`
 * - Error functions: `erf(u)`, `erfc(u)`
 * - Bessel functions: `besselJ(v, u)`, `besselK(v, u)`, `besselI(v, u)`, `besselY(v, u)`
 * - Power prefactors `x^s * f(x)` via the Meijer G shift identity (e.g. `sin(x)/x`)
 *
 * @param expr - Symbolic expression string
 * @param variable - Independent variable (inferred when omitted)
 * @returns Canonical {@link MeijerGForm} representation
 * @throws TypeError if `expr` is not a string
 * @throws Error if `expr` does not match a known Meijer G reduction
 */
export function meijerGReduce(expr: string, variable?: string): MeijerGForm {
  if (typeof expr !== 'string') {
    throw new TypeError(`meijerGReduce expects a string expression, got ${typeof expr}`);
  }
  const ast = parseExpr(expr);
  const vars = exprVars(ast);
  const v = variable ?? (vars.includes('x') ? 'x' : (vars[0] ?? 'x'));

  // Handle scalar constant factor or power factor x^s * inner(x) or inner(x) / x
  if (ast.kind === 'neg') {
    const inner = meijerGReduce(renderExpr(ast.arg), v);
    return formatMeijerG(
      multiplyPrefactors('-1', inner.prefactor),
      inner.a,
      inner.b,
      inner.argument
    );
  }
  if (ast.kind === 'div') {
    // 1/(1 + u)
    if (isOneExpr(ast.num)) {
      const plus = matchOnePlusArg(ast.den, v);
      if (plus !== null) {
        return formatMeijerG('1', [['0'], []], [['0'], []], plus.zExpr);
      }
      // 1/(1 + u)^a
      if (ast.den.kind === 'pow') {
        const plusPow = matchOnePlusArg(ast.den.base, v);
        const expRat = extractExactRat(ast.den.exp);
        if (plusPow !== null && expRat !== null) {
          const oneMinusA = formatBigRat(bigRatAdd(bigRat(1n, 1n), bigRatNeg(expRat)));
          const pref =
            expRat.num === 1n && expRat.den === 1n ? '1' : `1/gamma(${formatBigRat(expRat)})`;
          return formatMeijerG(pref, [[oneMinusA], []], [['0'], []], plusPow.zExpr);
        }
      }
    }
    // sin(x)/x -> x^(-1) * sin(x) using Meijer G shift rule!
    if (ast.den.kind === 'sym' && ast.den.name === v && ast.num.kind === 'call') {
      const baseForm = meijerGReduce(renderExpr(ast.num), v);
      // If argument is x^2/4 (degree 2, scale 1/4), multiplying by x^s shifts params by s/2 and scales by (1/4)^(-s/2)
      if (baseForm.argument === `${v}^2/4`) {
        const shift = bigRat(-1n, 2n);
        return formatMeijerG(
          `${baseForm.prefactor}/2`,
          [
            baseForm.a[0].map((p) => shiftParam(p, shift)),
            baseForm.a[1].map((p) => shiftParam(p, shift)),
          ],
          [
            baseForm.b[0].map((p) => shiftParam(p, shift)),
            baseForm.b[1].map((p) => shiftParam(p, shift)),
          ],
          baseForm.argument
        );
      }
    }
    // f(x) / const
    if (!exprContainsSymbol(ast.den, v)) {
      const inner = meijerGReduce(renderExpr(ast.num), v);
      const dStr = renderExpr(ast.den);
      const pref = inner.prefactor === '1' ? `1/${dStr}` : `(${inner.prefactor})/${dStr}`;
      return formatMeijerG(pref, inner.a, inner.b, inner.argument);
    }
  }

  if (ast.kind === 'mul') {
    const constParts: Expr[] = [];
    const varParts: Expr[] = [];
    for (const f of ast.factors) {
      if (exprContainsSymbol(f, v)) varParts.push(f);
      else constParts.push(f);
    }
    if (constParts.length > 0 && varParts.length === 1) {
      const inner = meijerGReduce(renderExpr(varParts[0]), v);
      const cStr = renderExpr(
        constParts.length === 1 ? constParts[0] : { kind: 'mul', factors: constParts }
      );
      return formatMeijerG(
        multiplyPrefactors(cStr, inner.prefactor),
        inner.a,
        inner.b,
        inner.argument
      );
    }
    // x^s * G(..., x) shift identity
    if (varParts.length === 2) {
      const m0 = matchMonomial(varParts[0], v);
      const m1 = matchMonomial(varParts[1], v);
      const mono =
        m0 !== null && varParts[1].kind === 'call'
          ? { m: m0, call: varParts[1] }
          : m1 !== null && varParts[0].kind === 'call'
            ? { m: m1, call: varParts[0] }
            : null;
      if (mono !== null) {
        const inner = meijerGReduce(renderExpr(mono.call), v);
        if (inner.argument === v) {
          const s = mono.m.exp;
          const cStr =
            constParts.length > 0
              ? renderExpr(
                  constParts.length === 1 ? constParts[0] : { kind: 'mul', factors: constParts }
                )
              : '1';
          const pref = multiplyPrefactors(mono.m.sign === -1 ? `-${cStr}` : cStr, inner.prefactor);
          return formatMeijerG(
            pref,
            [inner.a[0].map((p) => shiftParam(p, s)), inner.a[1].map((p) => shiftParam(p, s))],
            [inner.b[0].map((p) => shiftParam(p, s)), inner.b[1].map((p) => shiftParam(p, s))],
            inner.argument
          );
        }
      }
    }
  }

  // (1 + u)^a
  if (ast.kind === 'pow') {
    const plus = matchOnePlusArg(ast.base, v);
    const expRat = extractExactRat(ast.exp);
    if (plus !== null && expRat !== null) {
      const negA = bigRatNeg(expRat);
      const onePlusA = formatBigRat(bigRatAdd(bigRat(1n, 1n), expRat));
      const pref = negA.num === 1n && negA.den === 1n ? '1' : `1/gamma(${formatBigRat(negA)})`;
      return formatMeijerG(pref, [[onePlusA], []], [['0'], []], plus.zExpr);
    }
  }

  // Direct function call reductions
  if (ast.kind === 'call') {
    if (ast.args.length === 1) {
      const u = ast.args[0];
      switch (ast.fn) {
        case 'exp': {
          // exp(-z) = G_{0,1}^{1,0}((-;-), (0;-) | z)
          const zExpr = u.kind === 'neg' ? renderExpr(u.arg) : `-${renderExpr(u)}`;
          return formatMeijerG('1', [[], []], [['0'], []], zExpr);
        }
        case 'sin':
          return formatMeijerG('sqrt(pi)', [[], []], [['1/2'], ['0']], squareOver4(u));
        case 'cos':
          return formatMeijerG('sqrt(pi)', [[], []], [['0'], ['1/2']], squareOver4(u));
        case 'sinh':
          return formatMeijerG('-i*sqrt(pi)', [[], []], [['1/2'], ['0']], `-${squareOver4(u)}`);
        case 'cosh':
          return formatMeijerG('sqrt(pi)', [[], []], [['0'], ['1/2']], `-${squareOver4(u)}`);
        case 'log':
        case 'ln': {
          const plus = matchOnePlusArg(u, v);
          if (plus !== null) {
            return formatMeijerG('1', [['1', '1'], []], [['1'], ['0']], plus.zExpr);
          }
          break;
        }
        case 'atan':
          return formatMeijerG('1/2', [['1/2', '1'], []], [['1/2'], ['0']], squareOf(u));
        case 'atanh':
          return formatMeijerG('-i/2', [['1/2', '1'], []], [['1/2'], ['0']], `-${squareOf(u)}`);
        case 'asinh':
          return formatMeijerG('1/(2*sqrt(pi))', [['1', '1'], []], [['1/2'], ['0']], squareOf(u));
        case 'asin':
          return formatMeijerG(
            '-i/(2*sqrt(pi))',
            [['1', '1'], []],
            [['1/2'], ['0']],
            `-${squareOf(u)}`
          );
        case 'erf':
          return formatMeijerG('1/sqrt(pi)', [['1'], []], [['1/2'], ['0']], squareOf(u));
        case 'erfc':
          return formatMeijerG('1/sqrt(pi)', [[], ['1']], [['0', '1/2'], []], squareOf(u));
        case 'sqrt': {
          const plus = matchOnePlusArg(u, v);
          if (plus !== null) {
            return formatMeijerG('1/gamma(-1/2)', [['3/2'], []], [['0'], []], plus.zExpr);
          }
          break;
        }
        default:
          break;
      }
    }
    if (ast.args.length === 2) {
      const [orderNode, u] = ast.args;
      const ordRat = extractExactRat(orderNode);
      const halfOrd =
        ordRat !== null
          ? formatBigRat(bigRatDiv(ordRat, bigRat(2n, 1n)))
          : `${renderExpr(orderNode)}/2`;
      const negHalfOrd =
        ordRat !== null
          ? formatBigRat(bigRatDiv(bigRatNeg(ordRat), bigRat(2n, 1n)))
          : `-${renderExpr(orderNode)}/2`;
      const z = squareOver4(u);
      switch (ast.fn) {
        case 'besselJ':
          return formatMeijerG('1', [[], []], [[halfOrd], [negHalfOrd]], z);
        case 'besselK':
          return formatMeijerG('1/2', [[], []], [[halfOrd, negHalfOrd], []], z);
        case 'besselI': {
          // I_v(u) = (-i)^v * G_{0,2}^{1,0}((-;-), (v/2; -v/2) | -u^2/4)
          const pref =
            ordRat !== null && ordRat.num === 0n
              ? '1'
              : ordRat !== null && ordRat.num === 1n && ordRat.den === 1n
                ? '-i'
                : `(-i)^(${renderExpr(orderNode)})`;
          return formatMeijerG(pref, [[], []], [[halfOrd], [negHalfOrd]], `-${z}`);
        }
        case 'besselY': {
          const shiftY =
            ordRat !== null
              ? formatBigRat(
                  bigRatAdd(bigRatDiv(bigRatNeg(ordRat), bigRat(2n, 1n)), bigRat(-1n, 2n))
                )
              : `-(${renderExpr(orderNode)} + 1)/2`;
          return formatMeijerG('1', [[], [shiftY]], [[halfOrd, negHalfOrd], [shiftY]], z);
        }
        default:
          break;
      }
    }
  }

  throw new Error(`meijerGReduce: no Meijer G reduction rule for '${expr}' in '${v}'`);
}

// =============================================================================
// Row 31: foxHReduce
// =============================================================================

/**
 * Reduce an elementary, stretched-exponential, Mittag-Leffler, or special
 * function expression into its canonical Fox H-function form
 * (Mathematica `FoxHReduce[expr, x]`).
 *
 * Generalizes {@link meijerGReduce}: every Meijer G form embeds with unit
 * scales `A_i = B_j = 1`, and stretched exponentials `exp(-a*x^alpha)` and
 * `mittagLeffler(alpha, beta, -x)` reduce directly with non-unit Fox H scales.
 *
 * @param expr - Symbolic expression string
 * @param variable - Independent variable (inferred when omitted)
 * @returns Canonical {@link FoxHForm} representation
 * @throws TypeError if `expr` is not a string
 * @throws Error if `expr` does not match a known Fox H reduction
 */
export function foxHReduce(expr: string, variable?: string): FoxHForm {
  if (typeof expr !== 'string') {
    throw new TypeError(`foxHReduce expects a string expression, got ${typeof expr}`);
  }
  const ast = parseExpr(expr);
  const vars = exprVars(ast);
  const v = variable ?? (vars.includes('x') ? 'x' : (vars[0] ?? 'x'));

  // Genuine Fox H rule 1: stretched exponential exp(-a * x^alpha) for rational alpha != 1:
  // exp(-a * x^alpha) = (1/alpha) * H_{0,1}^{1,0}((-; -), ((0, 1/alpha); -) | a^(1/alpha) * x)
  if (ast.kind === 'call' && ast.fn === 'exp' && ast.args.length === 1) {
    const mono = matchMonomial(ast.args[0], v);
    if (
      mono !== null &&
      mono.sign === -1 &&
      mono.exp.num > 0n &&
      !(mono.exp.num === 1n && mono.exp.den === 1n)
    ) {
      const invAlpha = bigRatDiv(bigRat(1n, 1n), mono.exp);
      const invStr = formatBigRat(invAlpha);
      const cStr = renderExpr(mono.coeff);
      const arg = cStr === '1' ? v : `${cStr}^(${invStr})*${v}`;
      return formatFoxH(invStr, [[], []], [[{ param: '0', scale: invStr }], []], arg);
    }
  }

  // Genuine Fox H rule 2: Mittag-Leffler E_{alpha, beta}(-x) = H_{1,2}^{1,1}(((0,1);-), ((0,1);(1-beta, alpha)) | x)
  if (
    ast.kind === 'call' &&
    ast.fn === 'mittagLeffler' &&
    (ast.args.length === 2 || ast.args.length === 3)
  ) {
    const alpha = renderExpr(ast.args[0]);
    const beta = ast.args.length === 3 ? renderExpr(ast.args[1]) : '1';
    const argNode = ast.args[ast.args.length - 1];
    const zExpr = argNode.kind === 'neg' ? renderExpr(argNode.arg) : `-${renderExpr(argNode)}`;
    const betaRat = extractExactRat(
      ast.args.length === 3 ? ast.args[1] : { kind: 'num', value: 1, exact: bigRat(1n, 1n) }
    );
    const oneMinusBeta =
      betaRat !== null
        ? formatBigRat(bigRatAdd(bigRat(1n, 1n), bigRatNeg(betaRat)))
        : `1 - ${beta}`;
    return formatFoxH(
      '1',
      [[{ param: '0', scale: '1' }], []],
      [[{ param: '0', scale: '1' }], [{ param: oneMinusBeta, scale: alpha }]],
      zExpr
    );
  }

  // Lift any Meijer G reduction directly to Fox H with unit scale parameters (A_i = B_j = 1)
  const mg = meijerGReduce(expr, v);
  const lift = (arr: string[]): FoxHParam[] => arr.map((p) => ({ param: p, scale: '1' }));
  return formatFoxH(
    mg.prefactor,
    [lift(mg.a[0]), lift(mg.a[1])],
    [lift(mg.b[0]), lift(mg.b[1])],
    mg.argument
  );
}
