/**
 * Linear regression model (`fitlm`, `LinearModel`) with Wilkinson formula notation
 * and linear hypothesis testing (`linhyptest`), matching MATLAB Statistics Toolbox conventions.
 *
 * - {@link fitlm}: fits an ordinary or weighted least-squares linear model from a design
 *   matrix + response vector or a tabular dataset + Wilkinson formula string
 *   (e.g. `'y ~ x1 + x2 + x1:x2 + x1*x2 + x1^2 - 1'`).
 * - {@link LinearModel}: fitted model object exposing coefficient inference table
 *   (`estimate`, `se`, `tStat`, `pValue`), ANOVA table, R² / adjusted R², RMSE, residuals
 *   (raw, Pearson, standardized, studentized), leverage, Cook's distance, `predict()`,
 *   `predictInterval()`, `coefCI()`, and `coefTest()`.
 * - {@link linhyptest}: general linear hypothesis test `H0: H * b = c` (exact F-test for
 *   finite error degrees of freedom, Wald chi-squared test for infinite / omitted `dfe`).
 */
import {
  chiSquaredSF,
  fSF,
  studentTQuantile,
  studentTTwoSidedP,
} from '../distribution-functions/cdf-quantile.js';
import {
  assertFiniteMatrix2D,
  assertDoeFiniteNumber,
  assertFiniteVector,
  invertUpperTriangular,
  matMatMul,
  matVecMul,
  thinHouseholderQR,
  transposeMatrix,
  tryInvertMatrix,
} from '../experimental-design/helpers.js';

/** Result of a general linear hypothesis test `H0: H * b = c` ({@link linhyptest}). */
export interface LinHypTestResult {
  /** Upper-tail p-value for the F-statistic (finite `dfe`) or chi-squared statistic (`dfe = Infinity`). */
  pValue: number;
  /** Test F-statistic (`Q / rank`). */
  F: number;
  /** Wald chi-squared quadratic form `Q = (H b - c)^T (H covb H^T)^{-1} (H b - c)`. */
  chi2: number;
  /** Numerical row rank `r` of the contrast matrix `H`. */
  rank: number;
  /** Numerator degrees of freedom (`rank`). */
  df1: number;
  /** Denominator degrees of freedom (`dfe`, or `Infinity` for asymptotic chi-squared test). */
  df2: number;
}

/**
 * Test the linear hypothesis `H0: H * b = c` for a parameter estimate vector `b` and
 * covariance matrix `covb` (MATLAB `linhyptest`).
 *
 * When `dfe` is finite and positive, computes an exact F-test with `(rank, dfe)` degrees of
 * freedom. When `dfe` is omitted or `Infinity`, computes an asymptotic Wald chi-squared test
 * with `rank` degrees of freedom (`F = chi2 / rank`).
 *
 * @param b - Parameter estimate vector of length `p`
 * @param covb - Symmetric positive-semidefinite covariance matrix (`p x p`)
 * @param c - Hypothesized value vector of length `q` (defaults to zeros of length `q`)
 * @param H - Hypothesis contrast matrix of shape `q x p` (defaults to `I_p`)
 * @param dfe - Error degrees of freedom (defaults to `Infinity` for chi-squared test)
 * @returns Hypothesis test statistics `{ pValue, F, chi2, rank, df1, df2 }`
 * @throws TypeError on invalid argument types
 * @throws RangeError on dimension mismatch, non-finite inputs, or singular contrast covariance
 */
export function linhyptest(
  b: readonly number[] | Float64Array,
  covb: readonly (readonly number[])[],
  c?: readonly number[] | Float64Array | null,
  H?: readonly (readonly number[])[] | null,
  dfe: number = Infinity
): LinHypTestResult {
  const bVec = assertFiniteVector('linhyptest', 'b', b, 1);
  const p = bVec.length;
  const covMat = assertFiniteMatrix2D('linhyptest', 'covb', covb, p, p);
  if (covMat.length !== p || covMat[0].length !== p) {
    throw new RangeError(`linhyptest: covb must be a ${p}x${p} matrix`);
  }

  let Hmat: number[][];
  if (H === undefined || H === null) {
    Hmat = Array.from({ length: p }, (_, i) =>
      Array.from({ length: p }, (_, j) => (i === j ? 1 : 0))
    );
  } else {
    Hmat = assertFiniteMatrix2D('linhyptest', 'H', H, 1, p);
    if (Hmat[0].length !== p) {
      throw new RangeError(`linhyptest: H must have ${p} columns to match b`);
    }
  }
  const q = Hmat.length;

  let cVec: number[];
  if (c === undefined || c === null) {
    cVec = new Array<number>(q).fill(0);
  } else {
    cVec = assertFiniteVector('linhyptest', 'c', c, 1);
    if (cVec.length !== q) {
      throw new RangeError(`linhyptest: c length (${cVec.length}) must match H rows (${q})`);
    }
  }

  if (typeof dfe !== 'number') {
    throw new TypeError('linhyptest: dfe must be a number');
  }
  if (Number.isNaN(dfe) || dfe <= 0) {
    throw new RangeError('linhyptest: dfe must be positive or Infinity');
  }

  // Compute diff = H b - c and V = H covb H^T.
  const Hb = matVecMul(Hmat, bVec);
  const diff = Hb.map((v, i) => v - cVec[i]);
  const Ht = transposeMatrix(Hmat);
  const Hcov = matMatMul(Hmat, covMat);
  const V = matMatMul(Hcov, Ht);

  // Determine independent rows of H when q > 1 using row-reduced QR on H^T.
  const qrHt = thinHouseholderQR(Ht.length >= q ? Ht : padRows(Ht, q));
  const rank = qrHt.rank;
  if (rank === 0) {
    throw new RangeError('linhyptest: contrast matrix H has rank 0');
  }

  let Q: number;
  if (rank === q) {
    const Vinv = tryInvertMatrix(V, 1e-12);
    if (Vinv === null) {
      throw new RangeError('linhyptest: H * covb * H^T is singular');
    }
    const VinvDiff = matVecMul(Vinv, diff);
    Q = 0;
    for (let i = 0; i < q; i++) Q += diff[i] * VinvDiff[i];
  } else {
    // Select `rank` linearly independent rows of H via pivoted Gram-Schmidt.
    const indep = selectIndependentRows(Hmat, rank);
    const Hsub = indep.map((idx) => Hmat[idx]);
    const diffSub = indep.map((idx) => diff[idx]);
    const Vsub = matMatMul(matMatMul(Hsub, covMat), transposeMatrix(Hsub));
    const Vinv = tryInvertMatrix(Vsub, 1e-12);
    if (Vinv === null) {
      throw new RangeError('linhyptest: reduced contrast covariance matrix is singular');
    }
    const VinvDiff = matVecMul(Vinv, diffSub);
    Q = 0;
    for (let i = 0; i < rank; i++) Q += diffSub[i] * VinvDiff[i];
  }

  if (Q < 0 && Q > -1e-12) Q = 0;
  const F = Q / rank;
  const pValue = Number.isFinite(dfe) ? fSF(F, rank, dfe) : chiSquaredSF(Q, rank);

  return {
    pValue,
    F,
    chi2: Q,
    rank,
    df1: rank,
    df2: dfe,
  };
}

/** Pad a matrix with zero rows so Householder QR always has `rows >= cols`. */
function padRows(M: number[][], targetRows: number): number[][] {
  const out = M.map((r) => r.slice());
  const cols = M[0].length;
  while (out.length < targetRows) out.push(new Array<number>(cols).fill(0));
  return out;
}

/** Select `targetRank` linearly independent row indices via pivoted Gram-Schmidt. */
function selectIndependentRows(H: readonly (readonly number[])[], targetRank: number): number[] {
  const q = H.length;
  const p = H[0].length;
  const residual = H.map((r) => r.slice());
  const selected: number[] = [];
  const used = new Uint8Array(q);

  for (let step = 0; step < targetRank; step++) {
    let bestIdx = -1;
    let bestNormSq = -1;
    for (let i = 0; i < q; i++) {
      if (used[i]) continue;
      let ns = 0;
      for (let j = 0; j < p; j++) ns += residual[i][j] * residual[i][j];
      if (ns > bestNormSq) {
        bestNormSq = ns;
        bestIdx = i;
      }
    }
    if (bestIdx < 0 || bestNormSq <= 1e-24) break;
    selected.push(bestIdx);
    used[bestIdx] = 1;
    const invNorm = 1 / Math.sqrt(bestNormSq);
    const u = residual[bestIdx].map((v) => v * invNorm);
    for (let i = 0; i < q; i++) {
      if (used[i]) continue;
      let dot = 0;
      for (let j = 0; j < p; j++) dot += residual[i][j] * u[j];
      for (let j = 0; j < p; j++) residual[i][j] -= dot * u[j];
    }
  }
  return selected;
}

// =============================================================================
// Wilkinson formula parser
// =============================================================================

/** Single additive term in a Wilkinson linear model formula (product of variable powers). */
export interface FormulaTerm {
  /** Canonical display name (e.g. `'(Intercept)'`, `'x1'`, `'x1:x2'`, `'x1^2'`). */
  name: string;
  /** Map of variable name to positive integer exponent (empty map represents the intercept `1`). */
  powers: ReadonlyMap<string, number>;
}

/** Parsed Wilkinson formula specification. */
export interface ParsedWilkinsonFormula {
  /** Response variable name, or `null` when only the RHS was specified. */
  response: string | null;
  /** Whether the model includes an intercept term. */
  hasIntercept: boolean;
  /** Ordered deduplicated model terms (intercept first when present). */
  terms: FormulaTerm[];
  /** Distinct predictor variable names referenced across all terms. */
  predictors: string[];
}

type FormulaTokenKind = 'ident' | 'number' | 'op' | 'lparen' | 'rparen' | 'dot' | 'tilde';

interface FormulaToken {
  kind: FormulaTokenKind;
  value: string;
}

function tokenizeFormula(src: string): FormulaToken[] {
  const tokens: FormulaToken[] = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '~') {
      tokens.push({ kind: 'tilde', value: '~' });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ kind: 'lparen', value: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ kind: 'rparen', value: ')' });
      i++;
      continue;
    }
    if (ch === '.') {
      tokens.push({ kind: 'dot', value: '.' });
      i++;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === ':' || ch === '^') {
      tokens.push({ kind: 'op', value: ch });
      i++;
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < n && /[0-9]/.test(src[j])) j++;
      tokens.push({ kind: 'number', value: src.slice(i, j) });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_.]/.test(src[j])) j++;
      tokens.push({ kind: 'ident', value: src.slice(i, j) });
      i = j;
      continue;
    }
    throw new SyntaxError(`fitlm: unexpected character '${ch}' in Wilkinson formula '${src}'`);
  }
  return tokens;
}

/** Build a canonical key for a monomial map `varName -> positive int exponent`. */
function termKey(powers: ReadonlyMap<string, number>): string {
  if (powers.size === 0) return '1';
  const entries = [...powers.entries()].sort(([a], [b]) => a.localeCompare(b));
  return entries.map(([v, e]) => (e === 1 ? v : `${v}^${e}`)).join(':');
}

function termDisplayName(powers: ReadonlyMap<string, number>): string {
  if (powers.size === 0) return '(Intercept)';
  const entries = [...powers.entries()].sort(([a], [b]) => a.localeCompare(b));
  return entries.map(([v, e]) => (e === 1 ? v : `${v}^${e}`)).join(':');
}

function multiplyMonomials(
  a: ReadonlyMap<string, number>,
  b: ReadonlyMap<string, number>,
  allowPowers: boolean
): Map<string, number> {
  const out = new Map<string, number>(a);
  for (const [v, e] of b) {
    const prev = out.get(v) ?? 0;
    out.set(v, allowPowers ? prev + e : Math.max(prev, e));
  }
  return out;
}

/** Add a list of monomials to an ordered map without duplicates. */
function unionMonomials(
  target: Map<string, Map<string, number>>,
  items: readonly Map<string, number>[]
): void {
  for (const m of items) {
    const k = termKey(m);
    if (!target.has(k)) target.set(k, m);
  }
}

function subtractMonomials(
  target: Map<string, Map<string, number>>,
  items: readonly Map<string, number>[]
): void {
  for (const m of items) {
    target.delete(termKey(m));
  }
}

function crossTermSets(
  left: readonly Map<string, number>[],
  right: readonly Map<string, number>[],
  includeLower: boolean,
  allowPowers: boolean
): Map<string, number>[] {
  const out = new Map<string, Map<string, number>>();
  if (includeLower) {
    unionMonomials(out, left);
    unionMonomials(out, right);
  }
  for (const a of left) {
    for (const b of right) {
      const prod = multiplyMonomials(a, b, allowPowers);
      const k = termKey(prod);
      if (!out.has(k)) out.set(k, prod);
    }
  }
  return [...out.values()];
}

/**
 * Parse a MATLAB/Wilkinson linear model formula (e.g. `'y ~ x1 + x2 + x1:x2 + x1*x2 + x1^2 - 1'`).
 *
 * Supported syntax:
 * - `response ~ rhs` or RHS-only expression
 * - `+` (add terms), `-` (remove terms, e.g. `- 1` removes intercept)
 * - `:` (interaction product), `*` (crossing: `a*b = a + b + a:b`)
 * - `^` (polynomial power on a single variable `x^k`, or crossing order `(a + b + c)^k`)
 * - `I(x^k)` (explicit polynomial term without lower powers)
 * - `.` (all available predictor variables)
 * - Named model shortcuts: `'constant'`, `'linear'`, `'interactions'`, `'purequadratic'`, `'quadratic'`
 *
 * @param formula - Wilkinson formula string
 * @param availableVars - Available column/predictor names (used for `.` and named models)
 * @param defaultResponse - Optional response name when RHS-only or named shortcut is passed
 * @returns Parsed formula structure
 */
export function parseWilkinsonFormula(
  formula: string,
  availableVars: readonly string[],
  defaultResponse?: string
): ParsedWilkinsonFormula {
  if (typeof formula !== 'string' || formula.trim().length === 0) {
    throw new TypeError('fitlm: formula must be a non-empty string');
  }
  const trimmed = formula.trim();

  // Named model shortcuts matching MATLAB fitlm modelspec.
  const lower = trimmed.toLowerCase();
  if (
    !trimmed.includes('~') &&
    (lower === 'constant' ||
      lower === 'linear' ||
      lower === 'interactions' ||
      lower === 'purequadratic' ||
      lower === 'quadratic')
  ) {
    const preds = availableVars.filter((v) => v !== defaultResponse);
    const terms: FormulaTerm[] = [{ name: '(Intercept)', powers: new Map() }];
    if (lower !== 'constant') {
      for (const v of preds) terms.push({ name: v, powers: new Map([[v, 1]]) });
    }
    if (lower === 'interactions' || lower === 'quadratic') {
      for (let i = 0; i < preds.length; i++) {
        for (let j = i + 1; j < preds.length; j++) {
          const m = new Map<string, number>([
            [preds[i], 1],
            [preds[j], 1],
          ]);
          terms.push({ name: termDisplayName(m), powers: m });
        }
      }
    }
    if (lower === 'purequadratic' || lower === 'quadratic') {
      for (const v of preds) {
        const m = new Map<string, number>([[v, 2]]);
        terms.push({ name: termDisplayName(m), powers: m });
      }
    }
    return {
      response: defaultResponse ?? null,
      hasIntercept: true,
      terms,
      predictors: lower === 'constant' ? [] : preds,
    };
  }

  const tokens = tokenizeFormula(trimmed);
  const tildeIdx = tokens.findIndex((t) => t.kind === 'tilde');
  let response: string | null = defaultResponse ?? null;
  let rhsTokens: FormulaToken[];

  if (tildeIdx >= 0) {
    if (tokens.findIndex((t, idx) => idx > tildeIdx && t.kind === 'tilde') >= 0) {
      throw new SyntaxError(`fitlm: formula may contain at most one '~': '${formula}'`);
    }
    if (tildeIdx === 1 && tokens[0].kind === 'ident') {
      response = tokens[0].value;
    } else if (tildeIdx !== 0) {
      throw new SyntaxError(`fitlm: invalid left-hand side in formula '${formula}'`);
    }
    rhsTokens = tokens.slice(tildeIdx + 1);
  } else {
    rhsTokens = tokens;
  }

  if (rhsTokens.length === 0) {
    throw new SyntaxError(`fitlm: empty right-hand side in formula '${formula}'`);
  }

  const dotVars = availableVars.filter((v) => v !== response);
  let pos = 0;

  const peek = (): FormulaToken | undefined => rhsTokens[pos];
  const consume = (): FormulaToken => rhsTokens[pos++];

  // Grammar:
  //   Expr   := SignedTerm (('+' | '-') Cross)*
  //   Cross  := Inter ('*' Inter)*
  //   Inter  := Power (':' Power)*
  //   Power  := Primary ('^' Integer)?
  //   Primary := '1' | '0' | '.' | Ident | 'I' '(' Ident '^' Integer ')' | '(' Expr ')'
  function parseExpr(isTopLevel: boolean): {
    terms: Map<string, Map<string, number>>;
    explicitInterceptRemoved: boolean;
  } {
    const acc = new Map<string, Map<string, number>>();
    let explicitInterceptRemoved = false;

    // Leading unary '-' (rare) or '+'
    let sign: '+' | '-' = '+';
    const first = peek();
    if (first?.kind === 'op' && (first.value === '+' || first.value === '-')) {
      sign = first.value === '-' ? '-' : '+';
      consume();
    }

    const applyTerm = (op: '+' | '-', items: Map<string, number>[], isZeroToken: boolean): void => {
      if (isZeroToken) {
        if (op === '+') {
          acc.delete('1');
          explicitInterceptRemoved = true;
        }
        return;
      }
      if (op === '+') {
        unionMonomials(acc, items);
      } else {
        for (const m of items) {
          if (m.size === 0) explicitInterceptRemoved = true;
        }
        subtractMonomials(acc, items);
      }
    };

    const firstRes = parseCross();
    if (isTopLevel) {
      // Intercept included by default unless removed via `- 1` or `+ 0`.
      acc.set('1', new Map());
    }
    applyTerm(sign, firstRes.items, firstRes.isZero);

    while (true) {
      const tok = peek();
      if (tok?.kind === 'op' && (tok.value === '+' || tok.value === '-')) {
        consume();
        const nextRes = parseCross();
        applyTerm(tok.value === '-' ? '-' : '+', nextRes.items, nextRes.isZero);
      } else {
        break;
      }
    }

    return { terms: acc, explicitInterceptRemoved };
  }

  function parseCross(): { items: Map<string, number>[]; isZero: boolean } {
    let cur = parseInter();
    while (peek()?.kind === 'op' && peek()?.value === '*') {
      consume();
      const right = parseInter();
      cur = {
        items: crossTermSets(cur.items, right.items, true, true),
        isZero: false,
      };
    }
    return cur;
  }

  function parseInter(): { items: Map<string, number>[]; isZero: boolean } {
    let cur = parsePower();
    while (peek()?.kind === 'op' && peek()?.value === ':') {
      consume();
      const right = parsePower();
      cur = {
        items: crossTermSets(cur.items, right.items, false, true),
        isZero: false,
      };
    }
    return cur;
  }

  function parsePower(): { items: Map<string, number>[]; isZero: boolean } {
    const base = parsePrimary();
    if (peek()?.kind === 'op' && peek()?.value === '^') {
      consume();
      const expTok = peek();
      if (!expTok || expTok.kind !== 'number') {
        throw new SyntaxError(`fitlm: expected positive integer after '^' in formula '${formula}'`);
      }
      consume();
      const deg = Number(expTok.value);
      if (!Number.isInteger(deg) || deg < 1 || deg > 12) {
        throw new RangeError(`fitlm: formula power must be an integer in [1, 12], got ${deg}`);
      }
      if (base.isZero) return base;
      // Single variable x^k expands to x, x^2, ..., x^k (MATLAB Wilkinson convention).
      // Parenthesized sum (a + b + c)^k expands to all main effects + interactions up to order k.
      if (base.isSingleVar && base.items.length === 1) {
        const varName = [...base.items[0].keys()][0];
        const expanded: Map<string, number>[] = [];
        for (let d = 1; d <= deg; d++) {
          expanded.push(new Map([[varName, d]]));
        }
        return { items: expanded, isZero: false };
      }
      let acc = base.items.slice();
      for (let step = 2; step <= deg; step++) {
        acc = crossTermSets(acc, base.items, true, false);
      }
      return { items: acc, isZero: false };
    }
    return { items: base.items, isZero: base.isZero };
  }

  function parsePrimary(): { items: Map<string, number>[]; isZero: boolean; isSingleVar: boolean } {
    const tok = peek();
    if (!tok) {
      throw new SyntaxError(`fitlm: unexpected end of Wilkinson formula '${formula}'`);
    }
    if (tok.kind === 'number') {
      consume();
      if (tok.value === '1') {
        return { items: [new Map()], isZero: false, isSingleVar: false };
      }
      if (tok.value === '0') {
        return { items: [], isZero: true, isSingleVar: false };
      }
      throw new SyntaxError(
        `fitlm: unexpected numeric literal '${tok.value}' in formula '${formula}'`
      );
    }
    if (tok.kind === 'dot') {
      consume();
      return {
        items: dotVars.map((v) => new Map([[v, 1]])),
        isZero: false,
        isSingleVar: false,
      };
    }
    if (tok.kind === 'ident') {
      consume();
      // Support explicit pure polynomial term `I(x^k)`
      if (tok.value === 'I' && peek()?.kind === 'lparen') {
        consume();
        const varTok = consume();
        if (!varTok || varTok.kind !== 'ident') {
          throw new SyntaxError(`fitlm: expected variable name inside I(...) in '${formula}'`);
        }
        let exp = 1;
        if (peek()?.kind === 'op' && peek()?.value === '^') {
          consume();
          const numTok = consume();
          if (!numTok || numTok.kind !== 'number') {
            throw new SyntaxError(`fitlm: expected integer exponent inside I(...) in '${formula}'`);
          }
          exp = Number(numTok.value);
          if (!Number.isInteger(exp) || exp < 1 || exp > 12) {
            throw new RangeError(`fitlm: I(...) exponent must be an integer in [1, 12]`);
          }
        }
        const closeTok = consume();
        if (!closeTok || closeTok.kind !== 'rparen') {
          throw new SyntaxError(`fitlm: expected ')' to close I(...) in '${formula}'`);
        }
        return {
          items: [new Map([[varTok.value, exp]])],
          isZero: false,
          isSingleVar: false,
        };
      }
      return {
        items: [new Map([[tok.value, 1]])],
        isZero: false,
        isSingleVar: true,
      };
    }
    if (tok.kind === 'lparen') {
      consume();
      const sub = parseExpr(false);
      const closeTok = consume();
      if (!closeTok || closeTok.kind !== 'rparen') {
        throw new SyntaxError(`fitlm: missing closing ')' in formula '${formula}'`);
      }
      return { items: [...sub.terms.values()], isZero: false, isSingleVar: false };
    }
    throw new SyntaxError(`fitlm: unexpected token '${tok.value}' in formula '${formula}'`);
  }

  const parsed = parseExpr(true);
  if (pos < rhsTokens.length) {
    throw new SyntaxError(
      `fitlm: unexpected trailing token '${rhsTokens[pos].value}' in formula '${formula}'`
    );
  }

  const hasIntercept = parsed.terms.has('1') && !parsed.explicitInterceptRemoved;
  const orderedTerms: FormulaTerm[] = [];
  if (hasIntercept) {
    orderedTerms.push({ name: '(Intercept)', powers: new Map() });
  }
  const predictorSet = new Set<string>();
  for (const [k, m] of parsed.terms) {
    if (k === '1') continue;
    orderedTerms.push({ name: termDisplayName(m), powers: m });
    for (const v of m.keys()) predictorSet.add(v);
  }

  if (orderedTerms.length === 0) {
    throw new RangeError(`fitlm: formula '${formula}' specifies no model terms`);
  }

  return {
    response,
    hasIntercept,
    terms: orderedTerms,
    predictors: [...predictorSet],
  };
}

// =============================================================================
// LinearModel & fitlm
// =============================================================================

/** One row of the coefficient summary table on {@link LinearModel}. */
export interface LinearModelCoefficientRow {
  /** Term name (e.g. `'(Intercept)'`, `'x1'`, `'x1:x2'`, `'x1^2'`). */
  name: string;
  /** Estimated coefficient value. */
  estimate: number;
  /** Standard error of the estimate. */
  se: number;
  /** Student-t statistic (`estimate / se`). */
  tStat: number;
  /** Two-sided p-value (`2 * P(T_{dfError} >= |tStat|)`). */
  pValue: number;
}

/** One row in a {@link LinearModel} ANOVA table. */
export interface LinearModelAnovaRow {
  /** Term or source name. */
  name: string;
  /** Sum of squares. */
  ss: number;
  /** Degrees of freedom. */
  df: number;
  /** Mean square (`ss / df`). */
  ms: number;
  /** F-statistic (`ms / mse`). */
  fStat: number;
  /** Upper-tail F p-value. */
  pValue: number;
}

/** Full ANOVA table attached to {@link LinearModel}. */
export interface LinearModelAnovaTable {
  /** Overall regression model row. */
  model: LinearModelAnovaRow;
  /** Residual (error) row. */
  residual: { ss: number; df: number; ms: number };
  /** Total corrected (or uncorrected if no intercept) sum of squares row. */
  total: { ss: number; df: number };
  /** Type-III (marginal drop-one) ANOVA rows for each non-intercept model term. */
  terms: LinearModelAnovaRow[];
}

/** Residual vectors attached to {@link LinearModel}. */
export interface LinearModelResiduals {
  /** Raw residuals `e_i = y_i - yHat_i`. */
  raw: number[];
  /** Pearson residuals `sqrt(w_i) * e_i / rmse`. */
  pearson: number[];
  /** Internally studentized (standardized) residuals `sqrt(w_i) * e_i / (rmse * sqrt(1 - h_ii))`. */
  standardized: number[];
  /** Externally studentized (R-student) residuals using leave-one-out variance `s_(i)`. */
  studentized: number[];
}

/** Influence diagnostics attached to {@link LinearModel}. */
export interface LinearModelDiagnostics {
  /** Hat-matrix diagonal leverage `h_ii`. */
  leverage: number[];
  /** Cook's distance `D_i = (e_i^2 / (p * mse)) * (h_ii / (1 - h_ii)^2)`. */
  cooksDistance: number[];
  /** DFFITS influence measure `t_studentized_i * sqrt(h_ii / (1 - h_ii))`. */
  dffits: number[];
}

/** Prediction with confidence or prediction intervals from {@link LinearModel.predictInterval}. */
export interface LinearModelPredictionInterval {
  /** Point predictions `yHat = X_new * beta`. */
  fitted: number[];
  /** Lower and upper interval bounds `[lower, upper]` per observation. */
  ci: Array<[number, number]>;
  /** Standard error of each prediction (mean curve or new observation). */
  se: number[];
}

/** Options for {@link LinearModel.predictInterval}. */
export interface LinearModelPredictOptions {
  /** Significance level in `(0, 1)` (default `0.05` for 95% intervals). */
  alpha?: number;
  /** `'curve'` (confidence interval for mean response, default) or `'observation'` (prediction interval). */
  prediction?: 'curve' | 'observation';
}

/** Tabular data accepted by {@link fitlm} and {@link LinearModel.predict}. */
export type LinearModelTabularData =
  Record<string, readonly number[] | Float64Array> | readonly Record<string, number>[];

/** Options for {@link fitlm}. */
export interface FitLmOptions {
  /** Wilkinson formula or named model spec (e.g. `'linear'`, `'quadratic'`, `'y ~ x1*x2 + x1^2 - 1'`). */
  formula?: string;
  /** Include an intercept column when no explicit formula overrides it (default `true`). */
  intercept?: boolean;
  /** Predictor variable names when fitting from a numeric matrix `X`. */
  varNames?: readonly string[];
  /** Response variable name when fitting from a numeric vector `y` (default `'y'`). */
  responseName?: string;
  /** Positive observation weights for weighted least squares (length `n`). */
  weights?: readonly number[] | Float64Array;
  /** Observation indices (`0..n-1`) or boolean mask (`true` = exclude) to omit from the fit. */
  exclude?: readonly (number | boolean)[];
}

/** Internal construction payload for {@link LinearModel}. */
interface LinearModelInit {
  formula: string;
  responseName: string;
  predictorNames: string[];
  coefficientNames: string[];
  hasIntercept: boolean;
  terms: FormulaTerm[];
  coefficients: LinearModelCoefficientRow[];
  estimates: number[];
  se: number[];
  tStat: number[];
  pValues: number[];
  covb: number[][];
  anova: LinearModelAnovaTable;
  r2: number;
  adjR2: number;
  rmse: number;
  mse: number;
  sse: number;
  ssr: number;
  sst: number;
  dfModel: number;
  dfError: number;
  dfTotal: number;
  fStat: number;
  fPValue: number;
  logLikelihood: number;
  aic: number;
  bic: number;
  numObservations: number;
  numCoefficients: number;
  numPredictors: number;
  fitted: number[];
  residuals: LinearModelResiduals;
  diagnostics: LinearModelDiagnostics;
}

/**
 * Fitted ordinary or weighted linear regression model returned by {@link fitlm},
 * modeled after MATLAB's `LinearModel` class.
 */
export class LinearModelClass {
  /** Normalized Wilkinson formula describing the fitted model. */
  readonly formula: string;
  /** Name of the response variable. */
  readonly responseName: string;
  /** Predictor variable names used by the model. */
  readonly predictorNames: readonly string[];
  /** Ordered model coefficient names (matching `estimates` and `coefficients`). */
  readonly coefficientNames: readonly string[];
  /** Whether the model contains an intercept term. */
  readonly hasIntercept: boolean;
  /** Coefficient inference table (`name`, `estimate`, `se`, `tStat`, `pValue`). */
  readonly coefficients: readonly LinearModelCoefficientRow[];
  /** Estimated regression coefficients `beta`. */
  readonly estimates: readonly number[];
  /** Standard errors of the estimated coefficients. */
  readonly se: readonly number[];
  /** Student-t statistics for each coefficient (`H0: beta_j = 0`). */
  readonly tStat: readonly number[];
  /** Two-sided p-values for each coefficient's t-statistic. */
  readonly pValues: readonly number[];
  /** Estimated coefficient covariance matrix `mse * (X^T W X)^{-1}`. */
  readonly covb: readonly (readonly number[])[];
  /** Regression and Type-III term ANOVA table. */
  readonly anova: LinearModelAnovaTable;
  /** Ordinary and adjusted R² (`{ ordinary, adjusted }`). */
  readonly rSquared: { readonly ordinary: number; readonly adjusted: number };
  /** Ordinary coefficient of determination R². */
  readonly r2: number;
  /** Degrees-of-freedom adjusted R². */
  readonly adjR2: number;
  /** Root mean squared error `sqrt(MSE)`. */
  readonly rmse: number;
  /** Mean squared error `SSE / dfError`. */
  readonly mse: number;
  /** Residual sum of squares. */
  readonly sse: number;
  /** Regression (model) sum of squares. */
  readonly ssr: number;
  /** Total sum of squares. */
  readonly sst: number;
  /** Model degrees of freedom. */
  readonly dfModel: number;
  /** Residual (error) degrees of freedom. */
  readonly dfError: number;
  /** Total degrees of freedom. */
  readonly dfTotal: number;
  /** Overall model F-statistic. */
  readonly fStat: number;
  /** Upper-tail p-value of the overall F-statistic. */
  readonly fPValue: number;
  /** Gaussian maximum log-likelihood at the fitted parameters. */
  readonly logLikelihood: number;
  /** Akaike Information Criterion (`-2 * logL + 2 * (p + 1)`). */
  readonly aic: number;
  /** Bayesian Information Criterion (`-2 * logL + log(n) * (p + 1)`). */
  readonly bic: number;
  /** Number of observations used in the fit. */
  readonly numObservations: number;
  /** Number of estimated parameters `p`. */
  readonly numCoefficients: number;
  /** Number of distinct predictor variables. */
  readonly numPredictors: number;
  /** Fitted response values `yHat`. */
  readonly fitted: readonly number[];
  /** Raw, Pearson, standardized, and externally studentized residuals. */
  readonly residuals: LinearModelResiduals;
  /** Leverage (`h_ii`) vector (alias for `diagnostics.leverage`). */
  readonly leverage: readonly number[];
  /** Cook's distance vector (alias for `diagnostics.cooksDistance`). */
  readonly cooksDistance: readonly number[];
  /** Full observation influence diagnostics (`leverage`, `cooksDistance`, `dffits`). */
  readonly diagnostics: LinearModelDiagnostics;

  private readonly _terms: readonly FormulaTerm[];

  /**
   * Construct a fitted {@link LinearModel} instance.
   *
   * @internal
   */
  constructor(init: LinearModelInit) {
    this.formula = init.formula;
    this.responseName = init.responseName;
    this.predictorNames = init.predictorNames;
    this.coefficientNames = init.coefficientNames;
    this.hasIntercept = init.hasIntercept;
    this._terms = init.terms;
    this.coefficients = init.coefficients;
    this.estimates = init.estimates;
    this.se = init.se;
    this.tStat = init.tStat;
    this.pValues = init.pValues;
    this.covb = init.covb;
    this.anova = init.anova;
    this.rSquared = { ordinary: init.r2, adjusted: init.adjR2 };
    this.r2 = init.r2;
    this.adjR2 = init.adjR2;
    this.rmse = init.rmse;
    this.mse = init.mse;
    this.sse = init.sse;
    this.ssr = init.ssr;
    this.sst = init.sst;
    this.dfModel = init.dfModel;
    this.dfError = init.dfError;
    this.dfTotal = init.dfTotal;
    this.fStat = init.fStat;
    this.fPValue = init.fPValue;
    this.logLikelihood = init.logLikelihood;
    this.aic = init.aic;
    this.bic = init.bic;
    this.numObservations = init.numObservations;
    this.numCoefficients = init.numCoefficients;
    this.numPredictors = init.numPredictors;
    this.fitted = init.fitted;
    this.residuals = init.residuals;
    this.diagnostics = init.diagnostics;
    this.leverage = init.diagnostics.leverage;
    this.cooksDistance = init.diagnostics.cooksDistance;
  }

  /**
   * Predict response values at new predictor observations.
   *
   * Accepts a 2-D numeric matrix (`m x numPredictors`), a 1-D vector (when `numPredictors === 1`),
   * a column-oriented record (`Record<string, number[]>`), or an array of row records.
   *
   * @param xNew - New predictor observations
   * @returns Predicted response vector
   */
  predict(
    xNew: readonly (readonly number[])[] | readonly number[] | LinearModelTabularData
  ): number[] {
    const design = this._buildNewDesign(xNew, 'LinearModel.predict');
    return matVecMul(design, this.estimates);
  }

  /**
   * Predict response values together with confidence or prediction intervals and standard errors.
   *
   * @param xNew - New predictor observations
   * @param opts - Interval significance level `alpha` (default `0.05`) and `prediction` type
   * @returns `{ fitted, ci, se }`
   */
  predictInterval(
    xNew: readonly (readonly number[])[] | readonly number[] | LinearModelTabularData,
    opts?: LinearModelPredictOptions
  ): LinearModelPredictionInterval {
    const alpha = opts?.alpha ?? 0.05;
    assertDoeFiniteNumber('LinearModel.predictInterval', 'alpha', alpha);
    if (alpha <= 0 || alpha >= 1) {
      throw new RangeError('LinearModel.predictInterval: alpha must lie strictly in (0, 1)');
    }
    const mode = opts?.prediction ?? 'curve';
    if (mode !== 'curve' && mode !== 'observation') {
      throw new TypeError(
        "LinearModel.predictInterval: prediction must be 'curve' or 'observation'"
      );
    }
    const design = this._buildNewDesign(xNew, 'LinearModel.predictInterval');
    const fitted = matVecMul(design, this.estimates);
    const tCrit = this.dfError > 0 ? studentTQuantile(1 - alpha / 2, this.dfError) : NaN;
    const se = new Array<number>(design.length);
    const ci = new Array<[number, number]>(design.length);

    for (let i = 0; i < design.length; i++) {
      const row = design[i];
      const covRow = matVecMul(this.covb, row);
      let quad = 0;
      for (let j = 0; j < row.length; j++) quad += row[j] * covRow[j];
      const variance = mode === 'observation' ? quad + this.mse : quad;
      const sei = Math.sqrt(Math.max(0, variance));
      se[i] = sei;
      const half = tCrit * sei;
      ci[i] = [fitted[i] - half, fitted[i] + half];
    }
    return { fitted, ci, se };
  }

  /**
   * Compute `(1 - alpha)` two-sided confidence intervals for all model coefficients.
   *
   * @param alpha - Significance level in `(0, 1)` (default `0.05` for 95% CI)
   * @returns Array of `[lower, upper]` bounds, one per coefficient
   */
  coefCI(alpha = 0.05): Array<[number, number]> {
    assertDoeFiniteNumber('LinearModel.coefCI', 'alpha', alpha);
    if (alpha <= 0 || alpha >= 1) {
      throw new RangeError('LinearModel.coefCI: alpha must lie strictly in (0, 1)');
    }
    const tCrit = this.dfError > 0 ? studentTQuantile(1 - alpha / 2, this.dfError) : NaN;
    return this.estimates.map((est, j) => {
      const half = tCrit * this.se[j];
      return [est - half, est + half];
    });
  }

  /**
   * Test a linear hypothesis `H0: H * beta = c` on the fitted coefficients via {@link linhyptest}.
   *
   * @param H - Optional contrast matrix (defaults to testing all non-intercept coefficients, or all if no intercept)
   * @param c - Optional hypothesized right-hand-side vector (defaults to zeros)
   * @returns Hypothesis test result
   */
  coefTest(
    H?: readonly (readonly number[])[],
    c?: readonly number[] | Float64Array
  ): LinHypTestResult {
    let contrast = H;
    if (contrast === undefined) {
      const p = this.estimates.length;
      if (this.hasIntercept && p > 1) {
        contrast = Array.from({ length: p - 1 }, (_, i) =>
          Array.from({ length: p }, (_, j) => (j === i + 1 ? 1 : 0))
        );
      } else {
        contrast = Array.from({ length: p }, (_, i) =>
          Array.from({ length: p }, (_, j) => (i === j ? 1 : 0))
        );
      }
    }
    return linhyptest(this.estimates, this.covb, c ?? null, contrast, this.dfError);
  }

  private _buildNewDesign(
    xNew: readonly (readonly number[])[] | readonly number[] | LinearModelTabularData,
    fn: string
  ): number[][] {
    const cols = extractPredictorColumns(xNew, this.predictorNames, fn);
    const nRows = cols.nRows;
    return evaluateFormulaDesign(this._terms, cols.columns, nRows);
  }
}

/** Extract column map from tabular or matrix predictor input. */
function extractPredictorColumns(
  input: unknown,
  predictorNames: readonly string[],
  fn: string
): { columns: Map<string, number[]>; nRows: number } {
  if (Array.isArray(input)) {
    if (input.length === 0) {
      throw new RangeError(`${fn}: input must be non-empty`);
    }
    const first = input[0];
    if (typeof first === 'number') {
      if (predictorNames.length !== 1) {
        throw new RangeError(
          `${fn}: 1-D vector input requires a 1-predictor model (model has ${predictorNames.length})`
        );
      }
      const vec = assertFiniteVector(fn, 'xNew', input, 1);
      const columns = new Map<string, number[]>([[predictorNames[0], vec]]);
      return { columns, nRows: vec.length };
    }
    if (Array.isArray(first)) {
      const mat = assertFiniteMatrix2D(fn, 'xNew', input, 1, Math.max(1, predictorNames.length));
      if (mat[0].length !== predictorNames.length) {
        throw new RangeError(
          `${fn}: expected ${predictorNames.length} predictor columns, got ${mat[0].length}`
        );
      }
      const columns = new Map<string, number[]>();
      for (let j = 0; j < predictorNames.length; j++) {
        columns.set(
          predictorNames[j],
          mat.map((row) => row[j])
        );
      }
      return { columns, nRows: mat.length };
    }
    if (first !== null && typeof first === 'object') {
      return extractFromRowRecords(input, predictorNames, fn);
    }
    throw new TypeError(`${fn}: unsupported input array element type`);
  }
  if (input !== null && typeof input === 'object') {
    return extractFromColumnRecord(input, predictorNames, fn);
  }
  throw new TypeError(`${fn}: input must be a matrix, vector, or tabular dataset`);
}

function extractFromRowRecords(
  rows: readonly unknown[],
  requiredNames: readonly string[],
  fn: string
): { columns: Map<string, number[]>; nRows: number } {
  const n = rows.length;
  if (n === 0) throw new RangeError(`${fn}: empty data table`);
  const first = rows[0];
  if (first === null || typeof first !== 'object' || Array.isArray(first)) {
    throw new TypeError(`${fn}: table rows must be plain objects`);
  }
  const names = requiredNames.length > 0 ? requiredNames : Object.keys(first);
  const columns = new Map<string, number[]>();
  for (const name of names) columns.set(name, new Array<number>(n));

  for (let i = 0; i < n; i++) {
    const rec = rows[i];
    if (rec === null || typeof rec !== 'object' || Array.isArray(rec)) {
      throw new TypeError(`${fn}: row ${i} must be an object`);
    }
    for (const name of names) {
      const v = Reflect.get(rec, name);
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: missing or non-numeric column '${name}' at row ${i}`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`${fn}: non-finite value in column '${name}' at row ${i}`);
      }
      columns.get(name)![i] = v;
    }
  }
  return { columns, nRows: n };
}

function extractFromColumnRecord(
  table: object,
  requiredNames: readonly string[],
  fn: string
): { columns: Map<string, number[]>; nRows: number } {
  const keys = requiredNames.length > 0 ? requiredNames : Object.keys(table);
  if (keys.length === 0) throw new RangeError(`${fn}: data table has no columns`);
  const columns = new Map<string, number[]>();
  let nRows = -1;
  for (const name of keys) {
    const rawCol = Reflect.get(table, name);
    if (rawCol === undefined) {
      throw new RangeError(`${fn}: column '${name}' not found in data table`);
    }
    const vec = assertFiniteVector(fn, name, rawCol, 1);
    if (nRows < 0) nRows = vec.length;
    else if (vec.length !== nRows) {
      throw new RangeError(
        `${fn}: column '${name}' length (${vec.length}) does not match expected length (${nRows})`
      );
    }
    columns.set(name, vec);
  }
  return { columns, nRows };
}

function evaluateFormulaDesign(
  terms: readonly FormulaTerm[],
  columns: ReadonlyMap<string, readonly number[]>,
  nRows: number
): number[][] {
  const p = terms.length;
  const X: number[][] = Array.from({ length: nRows }, () => new Array<number>(p));
  for (let t = 0; t < p; t++) {
    const powers = terms[t].powers;
    if (powers.size === 0) {
      for (let i = 0; i < nRows; i++) X[i][t] = 1;
      continue;
    }
    const entries = [...powers.entries()].map(([v, e]) => {
      const col = columns.get(v);
      if (!col) {
        throw new RangeError(`fitlm: variable '${v}' referenced in formula was not found in data`);
      }
      return { col, exp: e };
    });
    for (let i = 0; i < nRows; i++) {
      let val = 1;
      for (let k = 0; k < entries.length; k++) {
        const x = entries[k].col[i];
        const e = entries[k].exp;
        if (e === 1) val *= x;
        else if (e === 2) val *= x * x;
        else val *= Math.pow(x, e);
      }
      X[i][t] = val;
    }
  }
  return X;
}

/**
 * Fit an ordinary or weighted linear regression model (MATLAB `fitlm`).
 *
 * Supports two calling forms:
 * 1. Matrix form: `fitlm(X, y, opts?)` where `X` is an `n x k` matrix (or length-`n` vector)
 *    and `y` is a length-`n` response vector.
 * 2. Tabular formula form: `fitlm(data, formula, opts?)` where `data` is a column record
 *    `Record<string, number[]>` or row array `Record<string, number>[]`, and `formula` is a
 *    Wilkinson formula such as `'y ~ x1 + x2 + x1:x2 + x1*x2 + x1^2 - 1'`.
 *
 * @param xOrTable - Predictor matrix/vector or tabular dataset
 * @param yOrFormula - Response vector or Wilkinson formula string
 * @param opts - Optional fitting options (`formula`, `intercept`, `varNames`, `responseName`, `weights`, `exclude`)
 * @returns Fitted {@link LinearModel} instance
 * @throws TypeError on invalid argument types
 * @throws RangeError on empty/non-finite data, rank-deficient design, or insufficient observations
 */
export function fitlm(
  xOrTable: readonly (readonly number[])[] | readonly number[] | Float64Array,
  yOrFormula: readonly number[] | Float64Array,
  opts?: FitLmOptions
): LinearModelClass;
export function fitlm(
  data: LinearModelTabularData,
  formula: string,
  opts?: FitLmOptions
): LinearModelClass;
export function fitlm(
  xOrTable:
    readonly (readonly number[])[] | readonly number[] | Float64Array | LinearModelTabularData,
  yOrFormula: readonly number[] | Float64Array | string,
  opts?: FitLmOptions
): LinearModelClass {
  let columns: Map<string, number[]>;
  let yAll: number[];
  let nAll: number;
  let availableVars: string[];
  let responseName: string;
  let parsed: ParsedWilkinsonFormula;

  if (typeof yOrFormula === 'string') {
    // Tabular + Wilkinson formula form.
    const extracted = Array.isArray(xOrTable)
      ? extractFromRowRecords(xOrTable, [], 'fitlm')
      : xOrTable !== null && typeof xOrTable === 'object'
        ? extractFromColumnRecord(xOrTable, [], 'fitlm')
        : (() => {
            throw new TypeError(
              'fitlm: first argument must be a table object or array of row objects when second argument is a formula'
            );
          })();
    columns = extracted.columns;
    nAll = extracted.nRows;
    availableVars = [...columns.keys()];
    const defaultResp = opts?.responseName ?? availableVars[availableVars.length - 1];
    parsed = parseWilkinsonFormula(yOrFormula, availableVars, defaultResp);
    responseName = parsed.response ?? defaultResp;
    const respCol = columns.get(responseName);
    if (!respCol) {
      throw new RangeError(`fitlm: response variable '${responseName}' not found in data`);
    }
    yAll = respCol;
  } else {
    // Matrix/vector + response vector form.
    yAll = assertFiniteVector('fitlm', 'y', yOrFormula, 1);
    nAll = yAll.length;
    responseName = opts?.responseName ?? 'y';

    let Xmat: number[][];
    if (xOrTable instanceof Float64Array) {
      const vec = assertFiniteVector('fitlm', 'X', xOrTable, 1);
      Xmat = vec.map((v) => [v]);
    } else if (Array.isArray(xOrTable)) {
      if (xOrTable.length === 0) {
        throw new RangeError('fitlm: X must be non-empty');
      }
      if (typeof xOrTable[0] === 'number') {
        const vec = assertFiniteVector('fitlm', 'X', xOrTable, 1);
        Xmat = vec.map((v) => [v]);
      } else {
        Xmat = assertFiniteMatrix2D('fitlm', 'X', xOrTable, 1, 1);
      }
    } else {
      throw new TypeError('fitlm: X must be a 1-D vector or 2-D matrix of finite numbers');
    }

    if (Xmat.length !== nAll) {
      throw new RangeError(`fitlm: X row count (${Xmat.length}) must match y length (${nAll})`);
    }
    const k = Xmat[0].length;
    const varNames =
      opts?.varNames !== undefined
        ? [...opts.varNames]
        : Array.from({ length: k }, (_, j) => `x${j + 1}`);
    if (varNames.length !== k) {
      throw new RangeError(
        `fitlm: varNames length (${varNames.length}) must match X columns (${k})`
      );
    }

    columns = new Map<string, number[]>();
    for (let j = 0; j < k; j++) {
      columns.set(
        varNames[j],
        Xmat.map((row) => row[j])
      );
    }
    columns.set(responseName, yAll);
    availableVars = [...varNames];

    if (opts?.formula !== undefined) {
      parsed = parseWilkinsonFormula(opts.formula, availableVars, responseName);
    } else {
      const useIntercept = opts?.intercept !== false;
      const terms: FormulaTerm[] = [];
      if (useIntercept) terms.push({ name: '(Intercept)', powers: new Map() });
      for (const v of varNames) terms.push({ name: v, powers: new Map([[v, 1]]) });
      parsed = {
        response: responseName,
        hasIntercept: useIntercept,
        terms,
        predictors: varNames,
      };
    }
  }

  // Handle optional observation exclusion.
  const keepMask = new Uint8Array(nAll).fill(1);
  if (opts?.exclude !== undefined) {
    if (!Array.isArray(opts.exclude)) {
      throw new TypeError('fitlm: exclude must be an array of indices or booleans');
    }
    if (opts.exclude.length > 0 && typeof opts.exclude[0] === 'boolean') {
      if (opts.exclude.length !== nAll) {
        throw new RangeError(`fitlm: boolean exclude mask length must equal ${nAll}`);
      }
      for (let i = 0; i < nAll; i++) {
        if (opts.exclude[i] === true) keepMask[i] = 0;
      }
    } else {
      for (const idx of opts.exclude) {
        if (typeof idx !== 'number' || !Number.isInteger(idx) || idx < 0 || idx >= nAll) {
          throw new RangeError(`fitlm: exclude index ${String(idx)} out of range [0, ${nAll - 1}]`);
        }
        keepMask[idx] = 0;
      }
    }
  }

  // Handle optional observation weights.
  let weightsAll: number[] | null = null;
  if (opts?.weights !== undefined) {
    weightsAll = assertFiniteVector('fitlm', 'weights', opts.weights, nAll);
    if (weightsAll.length !== nAll) {
      throw new RangeError(
        `fitlm: weights length (${weightsAll.length}) must match observations (${nAll})`
      );
    }
    for (let i = 0; i < nAll; i++) {
      if (keepMask[i] && !(weightsAll[i] > 0)) {
        throw new RangeError(`fitlm: weights[${i}] must be strictly positive`);
      }
    }
  }

  // Filter included observations.
  const keptIndices: number[] = [];
  for (let i = 0; i < nAll; i++) {
    if (keepMask[i]) keptIndices.push(i);
  }
  const n = keptIndices.length;
  const p = parsed.terms.length;
  if (n === 0) throw new RangeError('fitlm: no observations remaining after exclusions');
  if (n < p) {
    throw new RangeError(`fitlm: need at least as many observations (${n}) as parameters (${p})`);
  }

  const filteredCols = new Map<string, number[]>();
  for (const [name, col] of columns) {
    filteredCols.set(
      name,
      keptIndices.map((idx) => col[idx])
    );
  }
  const y = keptIndices.map((idx) => yAll[idx]);
  const w = weightsAll ? keptIndices.map((idx) => weightsAll![idx]) : new Array<number>(n).fill(1);
  const sqrtW = w.map((wi) => Math.sqrt(wi));

  const X = evaluateFormulaDesign(parsed.terms, filteredCols, n);
  const Xw = X.map((row, i) => row.map((v) => v * sqrtW[i]));
  const yw = y.map((yi, i) => yi * sqrtW[i]);

  // Solve via Householder QR for full double-precision stability.
  const { Q, R, rank } = thinHouseholderQR(Xw);
  if (rank < p) {
    throw new RangeError(
      `fitlm: design matrix is rank-deficient (rank ${rank} < ${p} parameters); predictors are collinear`
    );
  }

  // beta = R^{-1} Q^T y_w
  const QtY = new Array<number>(p).fill(0);
  for (let j = 0; j < p; j++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += Q[i][j] * yw[i];
    QtY[j] = s;
  }

  const Rinv = invertUpperTriangular(R);
  if (Rinv === null) {
    throw new RangeError('fitlm: design matrix is singular');
  }
  const estimates = matVecMul(Rinv, QtY);
  const XtXinv = matMatMul(Rinv, transposeMatrix(Rinv));

  // Fitted values and residuals.
  const fitted = matVecMul(X, estimates);
  const rawResiduals = y.map((yi, i) => yi - fitted[i]);
  let sse = 0;
  for (let i = 0; i < n; i++) sse += w[i] * rawResiduals[i] * rawResiduals[i];

  const dfError = n - p;
  const mse = dfError > 0 ? sse / dfError : NaN;
  const rmse = dfError > 0 ? Math.sqrt(mse) : NaN;

  // Weighted mean of y for corrected SST when intercept is present.
  let sumW = 0;
  let sumWy = 0;
  for (let i = 0; i < n; i++) {
    sumW += w[i];
    sumWy += w[i] * y[i];
  }
  const yBar = sumWy / sumW;

  let sst = 0;
  if (parsed.hasIntercept) {
    for (let i = 0; i < n; i++) {
      const d = y[i] - yBar;
      sst += w[i] * d * d;
    }
  } else {
    for (let i = 0; i < n; i++) sst += w[i] * y[i] * y[i];
  }
  const ssr = Math.max(0, sst - sse);
  const dfTotal = parsed.hasIntercept ? n - 1 : n;
  const dfModel = parsed.hasIntercept ? p - 1 : p;

  const r2 = sst === 0 ? 1 : 1 - sse / sst;
  const adjR2 = dfError > 0 && dfTotal > 0 ? 1 - ((1 - r2) * dfTotal) / dfError : NaN;

  const msModel = dfModel > 0 ? ssr / dfModel : NaN;
  const fStat =
    dfModel > 0 && dfError > 0 ? (mse === 0 ? (ssr === 0 ? 0 : Infinity) : msModel / mse) : NaN;
  const fPValue = dfModel > 0 && dfError > 0 ? fSF(fStat, dfModel, dfError) : NaN;

  // Coefficient covariance, SE, t-stat, p-values.
  const covb: number[][] = XtXinv.map((row) => row.map((v) => v * mse));
  const se = new Array<number>(p);
  const tStat = new Array<number>(p);
  const pValues = new Array<number>(p);
  const coefficientNames = parsed.terms.map((t) => t.name);
  const coefficients: LinearModelCoefficientRow[] = new Array(p);

  for (let j = 0; j < p; j++) {
    const varJ = Math.max(0, covb[j][j]);
    const sej = Math.sqrt(varJ);
    se[j] = sej;
    const tj =
      sej === 0
        ? estimates[j] === 0
          ? 0
          : Math.sign(estimates[j]) * Infinity
        : estimates[j] / sej;
    tStat[j] = tj;
    const pj = dfError > 0 ? studentTTwoSidedP(tj, dfError) : NaN;
    pValues[j] = pj;
    coefficients[j] = {
      name: coefficientNames[j],
      estimate: estimates[j],
      se: sej,
      tStat: tj,
      pValue: pj,
    };
  }

  // Leverage, Cook's distance, standardized & externally studentized residuals, DFFITS.
  const leverage = new Array<number>(n);
  const pearson = new Array<number>(n);
  const standardized = new Array<number>(n);
  const studentized = new Array<number>(n);
  const cooksDistance = new Array<number>(n);
  const dffits = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    let h = 0;
    for (let j = 0; j < p; j++) h += Q[i][j] * Q[i][j];
    // Guard floating-point rounding slightly outside [0, 1].
    if (h < 0) h = 0;
    if (h > 1) h = 1;
    leverage[i] = h;

    const ew = sqrtW[i] * rawResiduals[i];
    pearson[i] = rmse > 0 ? ew / rmse : NaN;
    const oneMinusH = 1 - h;
    if (oneMinusH <= 1e-15 || !(rmse > 0)) {
      standardized[i] = NaN;
      studentized[i] = NaN;
      cooksDistance[i] = NaN;
      dffits[i] = NaN;
    } else {
      const rStd = ew / (rmse * Math.sqrt(oneMinusH));
      standardized[i] = rStd;
      cooksDistance[i] = ((rStd * rStd) / p) * (h / oneMinusH);
      if (dfError > 1) {
        const sseMinusI = Math.max(0, sse - (ew * ew) / oneMinusH);
        const sMinusI = Math.sqrt(sseMinusI / (dfError - 1));
        const rStud = sMinusI > 0 ? ew / (sMinusI * Math.sqrt(oneMinusH)) : NaN;
        studentized[i] = rStud;
        dffits[i] = rStud * Math.sqrt(h / oneMinusH);
      } else {
        studentized[i] = NaN;
        dffits[i] = NaN;
      }
    }
  }

  // Type-III (marginal drop-one) ANOVA rows for each non-intercept coefficient:
  // For a single-df term j, SS_III(j) = beta_j^2 / (X^T W X)^{-1}_{jj} = t_j^2 * MSE.
  const anovaTerms: LinearModelAnovaRow[] = [];
  for (let j = 0; j < p; j++) {
    if (parsed.terms[j].powers.size === 0) continue;
    const diagInv = XtXinv[j][j];
    const ssTerm = diagInv > 0 ? (estimates[j] * estimates[j]) / diagInv : 0;
    const fTerm = dfError > 0 ? (mse === 0 ? (ssTerm === 0 ? 0 : Infinity) : ssTerm / mse) : NaN;
    const pTerm = dfError > 0 ? fSF(fTerm, 1, dfError) : NaN;
    anovaTerms.push({
      name: coefficientNames[j],
      ss: ssTerm,
      df: 1,
      ms: ssTerm,
      fStat: fTerm,
      pValue: pTerm,
    });
  }

  // Gaussian MLE log-likelihood, AIC, BIC (matching MATLAB LinearModel: k = p + 1 for sigma^2).
  let sumLogW = 0;
  for (let i = 0; i < n; i++) sumLogW += Math.log(w[i]);
  const sigma2Mle = sse / n;
  const logLikelihood =
    sigma2Mle > 0 ? -0.5 * n * (Math.log(2 * Math.PI * sigma2Mle) + 1) + 0.5 * sumLogW : Infinity;
  const kParams = p + 1;
  const aic = Number.isFinite(logLikelihood) ? -2 * logLikelihood + 2 * kParams : -Infinity;
  const bic = Number.isFinite(logLikelihood)
    ? -2 * logLikelihood + Math.log(n) * kParams
    : -Infinity;

  const rhsNames = parsed.terms.filter((t) => t.powers.size > 0).map((t) => t.name);
  const rhsStr =
    rhsNames.length > 0
      ? parsed.hasIntercept
        ? `1 + ${rhsNames.join(' + ')}`
        : `${rhsNames.join(' + ')} - 1`
      : '1';
  const normalizedFormula = `${responseName} ~ ${rhsStr}`;

  return new LinearModelClass({
    formula: normalizedFormula,
    responseName,
    predictorNames: parsed.predictors,
    coefficientNames,
    hasIntercept: parsed.hasIntercept,
    terms: parsed.terms,
    coefficients,
    estimates,
    se,
    tStat,
    pValues,
    covb,
    anova: {
      model: {
        name: 'Model',
        ss: ssr,
        df: dfModel,
        ms: msModel,
        fStat,
        pValue: fPValue,
      },
      residual: { ss: sse, df: dfError, ms: mse },
      total: { ss: sst, df: dfTotal },
      terms: anovaTerms,
    },
    r2,
    adjR2,
    rmse,
    mse,
    sse,
    ssr,
    sst,
    dfModel,
    dfError,
    dfTotal,
    fStat,
    fPValue,
    logLikelihood,
    aic,
    bic,
    numObservations: n,
    numCoefficients: p,
    numPredictors: parsed.predictors.length,
    fitted,
    residuals: {
      raw: rawResiduals,
      pearson,
      standardized,
      studentized,
    },
    diagnostics: {
      leverage,
      cooksDistance,
      dffits,
    },
  });
}
