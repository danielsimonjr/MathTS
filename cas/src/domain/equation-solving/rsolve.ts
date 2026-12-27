/**
 * Symbolic linear recurrence solver `RSolve` (Mathematica `RSolve`).
 *
 * Solves:
 * - Constant-coefficient homogeneous linear recurrences of arbitrary order (distinct real roots,
 *   exact quadratic radical roots such as Fibonacci, repeated roots, complex conjugate pairs)
 * - Constant-coefficient inhomogeneous linear recurrences with constant, polynomial, geometric,
 *   and polynomial-times-geometric forcing terms (including resonance)
 * - First-order variable-coefficient recurrences such as `a(n+1) = (n+1)*a(n)` (factorial / gamma form)
 * - Initial conditions passed either inline as equations or via an options record
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { evaluate } from '../../../../functions/src/support/evaluate.js';
import { Root } from '../../../../functions/src/special/wave-and-other/holonomic-roots.js';

/** Result returned by {@link RSolve}. */
export interface RSolveResult {
  /** Closed-form symbolic expression in `variable` (evaluable via MathTS `evaluate`). */
  readonly expression: string;
  /** Homogeneous part of the symbolic solution. */
  readonly homogeneous: string;
  /** Particular solution string (`'0'` for homogeneous recurrences). */
  readonly particular: string;
  /** Dependent sequence name (e.g. `'a'`). */
  readonly functionName: string;
  /** Independent integer variable name (e.g. `'n'`). */
  readonly variable: string;
  /** Order of the recurrence. */
  readonly order: number;
  /** Characteristic roots for constant-coefficient recurrences (empty for variable-coefficient). */
  readonly characteristicRoots: readonly (number | Complex)[];
  /**
   * Numerically evaluate the closed-form solution at integer `n`.
   * When undetermined constants `C1, C2, ...` remain, pass `constants` (defaults to `1` each).
   */
  readonly evaluate: (n: number, constants?: readonly number[]) => number;
}

/** Solve a square real linear system `A * x = b` via Gaussian elimination with partial pivoting. */
function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxAbs) {
        maxAbs = v;
        pivot = r;
      }
    }
    if (maxAbs < 1e-13) {
      throw new RangeError('RSolve: singular linear system when solving recurrence coefficients');
    }
    if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    const diag = M[col][col];
    for (let j = col; j <= n; j++) M[col][j] /= diag;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (factor !== 0) {
        for (let j = col; j <= n; j++) M[r][j] -= factor * M[col][j];
      }
    }
  }
  return M.map((row) => row[n]);
}

/** Evaluate a MathTS expression string to a real number. */
function evalNum(expr: string, scope: Record<string, number>): number {
  const v: unknown = evaluate(expr, scope);
  if (typeof v === 'number') return v;
  if (v instanceof Complex && Math.abs(v.im) < 1e-12) return v.re;
  throw new Error(`RSolve: expression "${expr}" did not evaluate to a real number`);
}

/** Format a real number cleanly for symbolic expressions (snapping near-integers / simple rationals). */
function fmtNum(x: number): string {
  if (Math.abs(x) < 1e-12) return '0';
  const rounded = Math.round(x);
  if (Math.abs(x - rounded) < 1e-11) return String(rounded);
  // Check simple fractions p/q with q <= 24
  for (let q = 2; q <= 24; q++) {
    const p = Math.round(x * q);
    if (Math.abs(x - p / q) < 1e-11) {
      return `(${p}/${q})`;
    }
  }
  // Check simple multiples of 1/sqrt(d) for d in {2, 3, 5, 6, 7, 13}
  for (const d of [2, 3, 5, 6, 7, 13]) {
    const scaled = x * Math.sqrt(d);
    const p = Math.round(scaled);
    if (p !== 0 && Math.abs(scaled - p) < 1e-11) {
      return p === 1 ? `(1/sqrt(${d}))` : p === -1 ? `(-1/sqrt(${d}))` : `(${p}/sqrt(${d}))`;
    }
  }
  return Number(x.toPrecision(15)).toString();
}

/** Format a base `r` raised to `n` cleanly. */
function fmtPower(baseExpr: string, varName: string): string {
  if (baseExpr === '1') return '1';
  if (baseExpr.startsWith('(') && baseExpr.endsWith(')')) {
    return `${baseExpr}^${varName}`;
  }
  if (/^-/.test(baseExpr)) return `(${baseExpr})^${varName}`;
  return `${baseExpr}^${varName}`;
}

/** Combine non-zero symbolic terms into a single clean sum expression. */
function joinTerms(terms: string[]): string {
  const nonZero = terms.filter((t) => t !== '0' && t.length > 0);
  if (nonZero.length === 0) return '0';
  let out = nonZero[0];
  for (let i = 1; i < nonZero.length; i++) {
    const t = nonZero[i];
    if (t.startsWith('-')) {
      out += ` - ${t.slice(1)}`;
    } else {
      out += ` + ${t}`;
    }
  }
  return out;
}

/** Multiply a numeric/symbolic coefficient by a basis expression cleanly. */
function scaleTerm(coeff: number | string, basis: string): string {
  if (typeof coeff === 'number') {
    if (Math.abs(coeff) < 1e-12) return '0';
    if (basis === '1') return fmtNum(coeff);
    if (Math.abs(coeff - 1) < 1e-11) return basis;
    if (Math.abs(coeff + 1) < 1e-11) return `-${basis}`;
    return `${fmtNum(coeff)}*${basis}`;
  }
  if (basis === '1') return coeff;
  return `${coeff}*${basis}`;
}

/** Format `n^p` cleanly. */
function fmtVarPow(varName: string, power: number): string {
  if (power === 0) return '1';
  if (power === 1) return varName;
  return `${varName}^${power}`;
}

/** Extract clean function name from `'a'`, `'a(n)'`, or `'a[n]'`. */
function parseFunctionName(func: string): string {
  if (typeof func !== 'string' || func.trim().length === 0) {
    throw new TypeError('RSolve: function name must be a non-empty string');
  }
  const m = /^\s*([a-zA-Z_]\w*)(?:\s*[([].*[)\]])?\s*$/.exec(func);
  if (!m) {
    throw new TypeError(`RSolve: invalid function specification "${func}"`);
  }
  return m[1];
}

/** Normalize brackets `a[...]` -> `a(...)` and split `lhs == rhs` / `lhs = rhs`. */
function splitEquation(eq: string, fnName: string): [string, string] {
  const bracketRe = new RegExp(`\\b${fnName}\\s*\\[([^\\]]+)\\]`, 'g');
  const norm = eq.replace(bracketRe, `${fnName}($1)`).trim();
  const eqIdx = norm.indexOf('==');
  if (eqIdx !== -1) {
    return [norm.slice(0, eqIdx).trim(), norm.slice(eqIdx + 2).trim()];
  }
  const singleIdx = norm.indexOf('=');
  if (singleIdx !== -1) {
    return [norm.slice(0, singleIdx).trim(), norm.slice(singleIdx + 1).trim()];
  }
  return [norm, '0'];
}

interface ParsedRecurrence {
  template: string;
  shifts: number[];
  minShift: number;
  order: number;
  rawExpr: string;
}

/** Parse the recurrence equation into a shifted template `F(n, __y0, ..., __yr) = 0`. */
function parseRecurrenceEquation(eq: string, fnName: string, varName: string): ParsedRecurrence {
  const [lhs, rhs] = splitEquation(eq, fnName);
  const combined = `(${lhs}) - (${rhs})`;

  // Match all occurrences of fnName(varName), fnName(varName + k), fnName(varName - k)
  const callRe = new RegExp(
    `\\b${fnName}\\s*\\(\\s*${varName}\\s*(?:([+-])\\s*(\\d+))?\\s*\\)`,
    'g'
  );
  const foundShifts = new Set<number>();
  let match: RegExpExecArray | null;
  while ((match = callRe.exec(combined)) !== null) {
    let shift = 0;
    if (match[1] !== undefined && match[2] !== undefined) {
      shift = (match[1] === '-' ? -1 : 1) * Number(match[2]);
    }
    foundShifts.add(shift);
  }
  if (foundShifts.size < 2) {
    throw new Error(
      `RSolve: expected a recurrence involving at least two shifts of ${fnName}(${varName})`
    );
  }
  const shifts = [...foundShifts].sort((a, b) => a - b);
  const minShift = shifts[0];
  const maxShift = shifts[shifts.length - 1];
  const order = maxShift - minShift;

  // Replace fnName(n + s) with placeholder __y{s - minShift}
  const template = combined.replace(callRe, (_full, signStr?: string, numStr?: string) => {
    let shift = 0;
    if (signStr !== undefined && numStr !== undefined) {
      shift = (signStr === '-' ? -1 : 1) * Number(numStr);
    }
    return `__y${shift - minShift}`;
  });

  // Shift n -> (n - minShift) inside the template if minShift !== 0 so recurrence is canonical:
  // sum_{j=0}^order c_j(n) * a(n + j) = g(n)
  let shiftedTemplate = template;
  if (minShift !== 0) {
    const varRe = new RegExp(`\\b${varName}\\b`, 'g');
    const shiftExpr = minShift > 0 ? `(${varName} - ${minShift})` : `(${varName} + ${-minShift})`;
    shiftedTemplate = template.replace(varRe, shiftExpr);
  }

  return { template: shiftedTemplate, shifts, minShift, order, rawExpr: combined };
}

interface HomogeneousBasisItem {
  readonly expr: string;
  readonly evalAt: (n: number) => number;
}

/** Build homogeneous basis functions and symbolic root strings from constant coefficients `[c_0, ..., c_r]`. */
function buildHomogeneousBasis(
  coeffs: readonly number[],
  varName: string
): {
  roots: Array<number | Complex>;
  basis: HomogeneousBasisItem[];
} {
  const order = coeffs.length - 1;
  // Exact symbolic quadratic root strings when order === 2
  const exactRootExprs = new Map<number, string>();
  const rawRoots: Array<number | Complex> = [];

  if (order === 1) {
    const r = -coeffs[0] / coeffs[1];
    rawRoots.push(r);
  } else if (order === 2) {
    const a = coeffs[2];
    const b = coeffs[1];
    const c = coeffs[0];
    const disc = b * b - 4 * a * c;
    if (disc > 1e-12) {
      const s = Math.sqrt(disc);
      const r1 = (-b + s) / (2 * a);
      const r2 = (-b - s) / (2 * a);
      rawRoots.push(r1, r2);
      // If disc is a small non-square integer, keep exact radical representation (e.g. Fibonacci sqrt(5))
      const discInt = Math.round(disc);
      const aInt = Math.round(a);
      const bInt = Math.round(b);
      if (
        Math.abs(disc - discInt) < 1e-11 &&
        Math.abs(a - aInt) < 1e-11 &&
        Math.abs(b - bInt) < 1e-11 &&
        Math.abs(s - Math.round(s)) > 1e-9
      ) {
        const negB = -bInt;
        const twoA = 2 * aInt;
        const formatQuad = (sign: '+' | '-'): string => {
          const num =
            negB === 0
              ? `${sign === '-' ? '-' : ''}sqrt(${discInt})`
              : `${negB} ${sign} sqrt(${discInt})`;
          return twoA === 1 ? `(${num})` : `((${num})/${twoA})`;
        };
        exactRootExprs.set(0, formatQuad('+'));
        exactRootExprs.set(1, formatQuad('-'));
      }
    } else if (Math.abs(disc) <= 1e-12) {
      const r = -b / (2 * a);
      rawRoots.push(r, r);
    } else {
      const re = -b / (2 * a);
      const im = Math.sqrt(-disc) / (2 * a);
      rawRoots.push(new Complex(re, -im), new Complex(re, im));
    }
  } else {
    for (let i = 1; i <= order; i++) {
      rawRoots.push(Root(coeffs, i).value);
    }
  }

  // Group roots into real multiplicities and complex conjugate pairs
  const used = new Array<boolean>(rawRoots.length).fill(false);
  const basis: HomogeneousBasisItem[] = [];

  for (let i = 0; i < rawRoots.length; i++) {
    if (used[i]) continue;
    const r = rawRoots[i];
    if (typeof r === 'number') {
      used[i] = true;
      let mult = 1;
      for (let j = i + 1; j < rawRoots.length; j++) {
        const rj = rawRoots[j];
        if (
          !used[j] &&
          typeof rj === 'number' &&
          Math.abs(rj - r) < 1e-6 * Math.max(1, Math.abs(r))
        ) {
          used[j] = true;
          mult++;
        }
      }
      const rootStr = exactRootExprs.get(i) ?? fmtNum(r);
      const powStr = fmtPower(rootStr, varName);
      for (let m = 0; m < mult; m++) {
        const nPowStr = fmtVarPow(varName, m);
        const expr = nPowStr === '1' ? powStr : powStr === '1' ? nPowStr : `${nPowStr}*${powStr}`;
        const rVal = r;
        const mVal = m;
        basis.push({
          expr,
          evalAt: (n: number) => (mVal === 0 ? 1 : Math.pow(n, mVal)) * Math.pow(rVal, n),
        });
      }
    } else {
      // Complex conjugate pair
      used[i] = true;
      const rho = Math.hypot(r.re, r.im);
      const theta = Math.atan2(Math.abs(r.im), r.re);
      let mult = 1;
      // Mark its conjugate partner and any repeated conjugate pairs
      for (let j = i + 1; j < rawRoots.length; j++) {
        const rj = rawRoots[j];
        if (!used[j] && rj instanceof Complex) {
          if (
            Math.abs(rj.re - r.re) < 1e-6 * Math.max(1, rho) &&
            Math.abs(rj.im + r.im) < 1e-6 * Math.max(1, rho)
          ) {
            used[j] = true;
            break;
          }
        }
      }
      for (let j = i + 1; j < rawRoots.length; j++) {
        const rj = rawRoots[j];
        if (
          !used[j] &&
          rj instanceof Complex &&
          Math.abs(rj.re - r.re) < 1e-6 * Math.max(1, rho) &&
          Math.abs(Math.abs(rj.im) - Math.abs(r.im)) < 1e-6 * Math.max(1, rho)
        ) {
          used[j] = true;
          // Also mark its conjugate
          for (let k = j + 1; k < rawRoots.length; k++) {
            const rk = rawRoots[k];
            if (
              !used[k] &&
              rk instanceof Complex &&
              Math.abs(rk.re - rj.re) < 1e-6 * Math.max(1, rho) &&
              Math.abs(rk.im + rj.im) < 1e-6 * Math.max(1, rho)
            ) {
              used[k] = true;
              break;
            }
          }
          mult++;
        }
      }

      const rhoStr = Math.abs(rho - 1) < 1e-11 ? '1' : fmtPower(fmtNum(rho), varName);
      const thetaStr = fmtNum(theta);
      for (let m = 0; m < mult; m++) {
        const nPowStr = fmtVarPow(varName, m);
        const prefix =
          nPowStr === '1'
            ? rhoStr === '1'
              ? ''
              : `${rhoStr}*`
            : rhoStr === '1'
              ? `${nPowStr}*`
              : `${nPowStr}*${rhoStr}*`;
        const mVal = m;
        basis.push({
          expr: `${prefix}cos(${thetaStr}*${varName})`,
          evalAt: (n: number) =>
            (mVal === 0 ? 1 : Math.pow(n, mVal)) * Math.pow(rho, n) * Math.cos(theta * n),
        });
        basis.push({
          expr: `${prefix}sin(${thetaStr}*${varName})`,
          evalAt: (n: number) =>
            (mVal === 0 ? 1 : Math.pow(n, mVal)) * Math.pow(rho, n) * Math.sin(theta * n),
        });
      }
    }
  }

  return { roots: rawRoots, basis };
}

/** Count multiplicity of real value `lambda` as a root of characteristic polynomial `coeffs`. */
function rootMultiplicity(coeffs: readonly number[], lambda: number): number {
  let poly = [...coeffs];
  let mult = 0;
  while (poly.length > 1) {
    let val = 0;
    for (let i = poly.length - 1; i >= 0; i--) {
      val = val * lambda + poly[i];
    }
    const scale = poly.reduce((s, c, i) => s + Math.abs(c) * Math.pow(Math.abs(lambda), i), 1);
    if (Math.abs(val) > 1e-9 * scale) break;
    mult++;
    // Differentiate polynomial
    const deriv: number[] = [];
    for (let i = 1; i < poly.length; i++) deriv.push(i * poly[i]);
    poly = deriv;
  }
  return mult;
}

/** Detect if sequence `vals[0..M]` is a polynomial of degree `<= maxDeg` (returns degree or `-1`). */
function detectPolynomialDegree(vals: readonly number[], maxDeg: number): number {
  const scale = vals.reduce((m, v) => Math.max(m, Math.abs(v)), 1);
  if (vals.every((v) => Math.abs(v) < 1e-11 * scale)) return -2; // identically zero
  let diffs = [...vals];
  for (let d = 0; d <= maxDeg; d++) {
    const next: number[] = [];
    for (let i = 0; i < diffs.length - 1; i++) {
      next.push(diffs[i + 1] - diffs[i]);
    }
    if (next.length >= 2 && next.every((v) => Math.abs(v) < 1e-9 * scale)) {
      return d;
    }
    diffs = next;
  }
  return -1;
}

/**
 * Find particular solution for constant-coefficient recurrence `sum c_j y(n+j) = g(n)`.
 * Supports zero, polynomial, geometric `b^n`, polynomial * geometric `P(n) * b^n`, and sums of such terms.
 */
function findParticularSolution(
  coeffs: readonly number[],
  evalG: (n: number) => number,
  rawExpr: string,
  varName: string
): { expr: string; evalAt: (n: number) => number } {
  const samples: number[] = [];
  for (let n = 0; n <= 10; n++) samples.push(evalG(n));

  // 1. Homogeneous: g(n) === 0
  const polyDeg = detectPolynomialDegree(samples, 6);
  if (polyDeg === -2) {
    return { expr: '0', evalAt: () => 0 };
  }

  // 2. Pure polynomial g(n) of degree d
  if (polyDeg >= 0) {
    const s = rootMultiplicity(coeffs, 1);
    const dim = polyDeg + 1;
    const A: number[][] = [];
    const rhsVec: number[] = [];
    for (let row = 0; row < dim; row++) {
      const nVal = row + 1;
      const aRow = new Array<number>(dim).fill(0);
      for (let k = 0; k < dim; k++) {
        let acc = 0;
        for (let j = 0; j < coeffs.length; j++) {
          acc += coeffs[j] * Math.pow(nVal + j, s + k);
        }
        aRow[k] = acc;
      }
      A.push(aRow);
      rhsVec.push(evalG(nVal));
    }
    const sol = solveLinearSystem(A, rhsVec);
    const terms: string[] = [];
    for (let k = 0; k < dim; k++) {
      terms.push(scaleTerm(sol[k], fmtVarPow(varName, s + k)));
    }
    return {
      expr: joinTerms(terms),
      evalAt: (n: number) => {
        let acc = 0;
        for (let k = 0; k < dim; k++) acc += sol[k] * Math.pow(n, s + k);
        return acc;
      },
    };
  }

  // 3. Detect exponential bases b^n appearing in rawExpr (or from g(n+1)/g(n) ratio)
  const bases = new Set<number>();
  const powRe = new RegExp(`(\\(?[+-]?\\d+(?:\\.\\d+)?\\)?)\\s*\\^\\s*\\(?\\s*${varName}`, 'g');
  let m: RegExpExecArray | null;
  while ((m = powRe.exec(rawExpr)) !== null) {
    const bVal = Number(m[1].replace(/[()]/g, ''));
    if (Number.isFinite(bVal) && bVal !== 0 && Math.abs(bVal - 1) > 1e-12) {
      bases.add(bVal);
    }
  }
  // Also check pure geometric ratio g(n+1)/g(n) when regex didn't catch e.g. 2^(n+1) or exp(n)
  if (bases.size === 0 && Math.abs(samples[4]) > 1e-12 && Math.abs(samples[5]) > 1e-12) {
    const r1 = samples[5] / samples[4];
    const r2 = samples[6] / samples[5];
    if (Math.abs(r1 - r2) < 1e-8 * Math.max(1, Math.abs(r1))) {
      bases.add(r1);
    }
  }

  // Try fitting a combined ansatz: polynomial (deg <= 3) + sum_{b in bases} P_b(n) * b^n
  if (bases.size > 0) {
    // Check single base P(n)*b^n first
    const baseList = [...bases];
    for (let maxPolyForBase = 0; maxPolyForBase <= 3; maxPolyForBase++) {
      for (const includePoly of [false, true]) {
        const ansatzFns: Array<{ expr: string; fn: (n: number) => number }> = [];
        if (includePoly) {
          const s1 = rootMultiplicity(coeffs, 1);
          for (let k = 0; k <= 2; k++) {
            const p = s1 + k;
            ansatzFns.push({
              expr: fmtVarPow(varName, p),
              fn: (n: number) => Math.pow(n, p),
            });
          }
        }
        for (const bVal of baseList) {
          const sb = rootMultiplicity(coeffs, bVal);
          const bPowStr = fmtPower(fmtNum(bVal), varName);
          for (let k = 0; k <= maxPolyForBase; k++) {
            const p = sb + k;
            const nPowStr = fmtVarPow(varName, p);
            ansatzFns.push({
              expr: nPowStr === '1' ? bPowStr : `${nPowStr}*${bPowStr}`,
              fn: (n: number) => Math.pow(n, p) * Math.pow(bVal, n),
            });
          }
        }

        const dim = ansatzFns.length;
        const A: number[][] = [];
        const rhsVec: number[] = [];
        for (let row = 0; row < dim; row++) {
          const nVal = row + 1;
          const aRow = new Array<number>(dim).fill(0);
          for (let col = 0; col < dim; col++) {
            let acc = 0;
            for (let j = 0; j < coeffs.length; j++) {
              acc += coeffs[j] * ansatzFns[col].fn(nVal + j);
            }
            aRow[col] = acc;
          }
          A.push(aRow);
          rhsVec.push(evalG(nVal));
        }

        try {
          const sol = solveLinearSystem(A, rhsVec);
          // Verify residual at unseen points n = dim + 1, dim + 2, dim + 3
          let ok = true;
          for (let checkN = dim + 1; checkN <= dim + 3; checkN++) {
            let lhsVal = 0;
            for (let j = 0; j < coeffs.length; j++) {
              let yp = 0;
              for (let col = 0; col < dim; col++) yp += sol[col] * ansatzFns[col].fn(checkN + j);
              lhsVal += coeffs[j] * yp;
            }
            const gVal = evalG(checkN);
            if (Math.abs(lhsVal - gVal) > 1e-7 * Math.max(1, Math.abs(gVal))) {
              ok = false;
              break;
            }
          }
          if (ok) {
            const terms = ansatzFns.map((item, idx) => scaleTerm(sol[idx], item.expr));
            return {
              expr: joinTerms(terms),
              evalAt: (n: number) => {
                let acc = 0;
                for (let col = 0; col < dim; col++) acc += sol[col] * ansatzFns[col].fn(n);
                return acc;
              },
            };
          }
        } catch {
          // Try next ansatz complexity
        }
      }
    }
  }

  // 4. First-order exact variation-of-parameters fallback: a(n+1) = r*a(n) + g(n)/c1
  if (coeffs.length === 2) {
    const r = -coeffs[0] / coeffs[1];
    const c1 = coeffs[1];
    return {
      expr: `sum(${fmtNum(r)}^(${varName} - 1 - k) * g(k), k, 0, ${varName} - 1)`,
      evalAt: (n: number) => {
        if (!Number.isInteger(n) || n < 0) return NaN;
        let acc = 0;
        for (let k = 0; k < n; k++) {
          acc += Math.pow(r, n - 1 - k) * (evalG(k) / c1);
        }
        return acc;
      },
    };
  }

  throw new Error('RSolve: unsupported inhomogeneous forcing term in linear recurrence');
}

/**
 * Symbolically solve a linear recurrence equation (Mathematica `RSolve`).
 *
 * Accepts a recurrence equation string (or array of equations including initial conditions),
 * the dependent sequence name (`'a'` or `'a(n)'` / `'a[n]'`), the independent variable name
 * (default `'n'`), and optional initial conditions `{ 0: y0, 1: y1, ... }`.
 *
 * @param equations - Recurrence equation string or array of equations + initial conditions
 * @param func - Dependent function name (e.g. `'a'`, `'a(n)'`, `'a[n]'`)
 * @param variable - Independent variable name (default `'n'`)
 * @param initialConditions - Optional initial values keyed by integer index
 * @returns {@link RSolveResult} containing symbolic `expression`, `characteristicRoots`, and `evaluate(n)`
 * @throws TypeError if arguments have invalid types
 * @throws Error if the recurrence is nonlinear or cannot be solved
 *
 * @example
 * // Fibonacci sequence
 * const fib = RSolve(['a(n+2) == a(n+1) + a(n)', 'a(0) == 0', 'a(1) == 1'], 'a', 'n');
 * fib.evaluate(10) // 55
 */
export function RSolve(
  equations: string | readonly string[],
  func: string,
  variable: string = 'n',
  initialConditions?: Readonly<Record<number, number>>
): RSolveResult {
  if (typeof equations !== 'string' && !Array.isArray(equations)) {
    throw new TypeError('RSolve: equations must be a string or an array of equation strings');
  }
  if (typeof variable !== 'string' || !/^[a-zA-Z_]\w*$/.test(variable)) {
    throw new TypeError('RSolve: variable must be a valid identifier string');
  }

  const fnName = parseFunctionName(func);
  const eqList = typeof equations === 'string' ? [equations] : [...equations];
  if (eqList.length === 0) {
    throw new TypeError('RSolve: equations cannot be empty');
  }

  const initMap = new Map<number, number>();
  if (initialConditions !== undefined) {
    if (typeof initialConditions !== 'object' || initialConditions === null) {
      throw new TypeError('RSolve: initialConditions must be an object mapping index -> value');
    }
    for (const [kStr, val] of Object.entries(initialConditions)) {
      const k = Number(kStr);
      if (!Number.isInteger(k) || typeof val !== 'number' || !Number.isFinite(val)) {
        throw new TypeError(
          'RSolve: initialConditions keys must be integers and values finite numbers'
        );
      }
      initMap.set(k, val);
    }
  }

  // Separate recurrence equation from initial condition equations like a(0) == 1
  const initRe = new RegExp(`^${fnName}\\s*\\(\\s*(-?\\d+)\\s*\\)$`);
  let recurrenceEq: string | null = null;
  for (const eq of eqList) {
    if (typeof eq !== 'string' || eq.trim().length === 0) {
      throw new TypeError('RSolve: each equation must be a non-empty string');
    }
    const [lhs, rhs] = splitEquation(eq, fnName);
    const mL = initRe.exec(lhs);
    const mR = initRe.exec(rhs);
    if (mL) {
      initMap.set(Number(mL[1]), evalNum(rhs, {}));
    } else if (mR) {
      initMap.set(Number(mR[1]), evalNum(lhs, {}));
    } else if (recurrenceEq === null) {
      recurrenceEq = eq;
    } else {
      throw new Error('RSolve: multiple recurrence equations are not supported');
    }
  }

  if (recurrenceEq === null) {
    throw new Error('RSolve: no recurrence equation found');
  }

  const parsed = parseRecurrenceEquation(recurrenceEq, fnName, variable);
  const { template, order, rawExpr } = parsed;

  // Helper to evaluate F(n; y0, ..., yr)
  const evalTemplate = (nVal: number, ys: readonly number[]): number => {
    const scope: Record<string, number> = { [variable]: nVal };
    for (let j = 0; j <= order; j++) {
      scope[`__y${j}`] = ys[j];
    }
    return evalNum(template, scope);
  };

  const zeros = new Array<number>(order + 1).fill(0);
  const evalG = (nVal: number): number => -evalTemplate(nVal, zeros);
  const evalCoeffAt = (j: number, nVal: number): number => {
    const e = [...zeros];
    e[j] = 1;
    return evalTemplate(nVal, e) - evalTemplate(nVal, zeros);
  };

  // Verify linearity at n = 1, 2
  for (const testN of [1, 2]) {
    const f0 = evalTemplate(testN, zeros);
    for (let j = 0; j <= order; j++) {
      const e1 = [...zeros];
      e1[j] = 1;
      const e2 = [...zeros];
      e2[j] = 2;
      const d1 = evalTemplate(testN, e1) - f0;
      const d2 = evalTemplate(testN, e2) - f0;
      if (Math.abs(d2 - 2 * d1) > 1e-8 * Math.max(1, Math.abs(d1))) {
        throw new Error('RSolve: recurrence must be linear in the unknown sequence');
      }
    }
  }

  // Check if coefficients are constant across n = 0, 1, 2, 3, 5
  const testNs = [0, 1, 2, 3, 5];
  const coeffSamples = Array.from({ length: order + 1 }, (_, j) =>
    testNs.map((nVal) => evalCoeffAt(j, nVal))
  );
  const isConstantCoeff = coeffSamples.every((arr) =>
    arr.every((v) => Math.abs(v - arr[0]) <= 1e-9 * Math.max(1, Math.abs(arr[0])))
  );

  // =========================================================================
  // Branch 1: First-order variable-coefficient recurrence a(n+1) = f(n)*a(n)
  // =========================================================================
  if (!isConstantCoeff) {
    if (order === 1) {
      const gSamples = testNs.map((nVal) => evalG(nVal));
      const isHomog = gSamples.every((v) => Math.abs(v) < 1e-11);
      if (isHomog) {
        // Ratio f(n) = -c0(n) / c1(n)
        const fAt = (nVal: number): number => -evalCoeffAt(0, nVal) / evalCoeffAt(1, nVal);
        const f0 = fAt(0);
        const f1 = fAt(1);
        const f2 = fAt(2);
        const f3 = fAt(3);
        const slope = f1 - f0;
        // Check if f(n) = slope * (n + beta) is linear in n (e.g., factorial f(n) = n + 1)
        if (
          Math.abs(slope) > 1e-12 &&
          Math.abs(f2 - (f0 + 2 * slope)) < 1e-9 &&
          Math.abs(f3 - (f0 + 3 * slope)) < 1e-9
        ) {
          const beta = f0 / slope;
          const isFactorial = Math.abs(slope - 1) < 1e-11 && Math.abs(beta - 1) < 1e-11;
          const c0Val = initMap.get(0);
          const hasIC = c0Val !== undefined;
          const scaleFactor = hasIC ? c0Val : 1;

          const baseExpr = isFactorial
            ? `factorial(${variable})`
            : Math.abs(slope - 1) < 1e-11
              ? `(gamma(${variable} + ${fmtNum(beta)}) / gamma(${fmtNum(beta)}))`
              : `(${fmtPower(fmtNum(slope), variable)} * gamma(${variable} + ${fmtNum(beta)}) / gamma(${fmtNum(beta)}))`;

          const homExpr = hasIC ? scaleTerm(scaleFactor, baseExpr) : `C1*${baseExpr}`;
          const evalFn = (n: number, constants?: readonly number[]): number => {
            if (!Number.isInteger(n) || n < 0) return NaN;
            const c = hasIC ? scaleFactor : (constants?.[0] ?? 1);
            if (isFactorial) {
              let p = c;
              for (let k = 1; k <= n; k++) p *= k;
              return p;
            }
            return c * Math.pow(slope, n) * Math.exp(_lgamma(n + beta) - _lgamma(beta));
          };

          return {
            expression: homExpr,
            homogeneous: homExpr,
            particular: '0',
            functionName: fnName,
            variable,
            order: 1,
            characteristicRoots: [],
            evaluate: evalFn,
          };
        }
      }
    }
    throw new Error(
      'RSolve: non-constant coefficient recurrences beyond linear first-order are not supported'
    );
  }

  // =========================================================================
  // Branch 2: Constant-coefficient linear recurrence sum_{j=0}^r c_j a(n+j) = g(n)
  // =========================================================================
  const coeffs = coeffSamples.map((arr) => arr[0]);
  if (Math.abs(coeffs[order]) < 1e-14) {
    throw new Error('RSolve: leading recurrence coefficient is zero');
  }

  const { roots, basis } = buildHomogeneousBasis(coeffs, variable);
  const particular = findParticularSolution(coeffs, evalG, rawExpr, variable);

  // If enough initial conditions are supplied, solve for C1, ..., C_order
  const initEntries = [...initMap.entries()].sort((a, b) => a[0] - b[0]);
  if (initEntries.length >= order) {
    const usedIC = initEntries.slice(0, order);
    const mat = usedIC.map(([nIdx]) => basis.map((b) => b.evalAt(nIdx)));
    const rhs = usedIC.map(([nIdx, yVal]) => yVal - particular.evalAt(nIdx));
    const constVals = solveLinearSystem(mat, rhs);

    const homTerms = basis.map((b, i) => scaleTerm(constVals[i], b.expr));
    const homExpr = joinTerms(homTerms);
    const fullExpr = joinTerms([...homTerms, particular.expr]);

    return {
      expression: fullExpr,
      homogeneous: homExpr,
      particular: particular.expr,
      functionName: fnName,
      variable,
      order,
      characteristicRoots: roots,
      evaluate: (n: number): number => {
        let acc = particular.evalAt(n);
        for (let i = 0; i < basis.length; i++) {
          acc += constVals[i] * basis[i].evalAt(n);
        }
        return acc;
      },
    };
  }

  // General solution with symbolic constants C1, ..., C_order
  const homTerms = basis.map((b, i) => scaleTerm(`C${i + 1}`, b.expr));
  const homExpr = joinTerms(homTerms);
  const fullExpr = joinTerms([...homTerms, particular.expr]);

  return {
    expression: fullExpr,
    homogeneous: homExpr,
    particular: particular.expr,
    functionName: fnName,
    variable,
    order,
    characteristicRoots: roots,
    evaluate: (n: number, constants?: readonly number[]): number => {
      let acc = particular.evalAt(n);
      for (let i = 0; i < basis.length; i++) {
        const c = constants?.[i] ?? 1;
        acc += c * basis[i].evalAt(n);
      }
      return acc;
    },
  };
}
