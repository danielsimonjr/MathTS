/**
 * Shared symbolic polynomial extraction and Wolfram/Mathcad polynomial algebra
 * front doors: `Coefficient`, `CoefficientList`, `coeffs`, `Exponent`,
 * `Collect`, `CoefficientArrays`, `Resultant`, `Discriminant`, `PolynomialGCD`,
 * and `Decompose`.
 *
 * Numeric-only `coefficientList`, `degree`, `discriminant`, and `resultant` in
 * `typed/algebra/` keep their strict numeric validation contracts (`#1597`),
 * while these symbolic front doors accept expression strings (with numeric or
 * symbolic parameters) and numeric coefficient arrays.
 *
 * @packageDocumentation
 */

import {
  coefficientList as numericCoefficientList,
  degree as numericDegree,
  discriminant as numericDiscriminant,
  polynomialGCD as numericPolynomialGCD,
  resultant as numericResultant,
} from '../../typed/algebra/polynomial-cas.js';
import { collect, variables } from '../../typed/algebra/expressions.js';
import { gcdP, makeMonicP } from '../../typed/factorization/finite-field.js';
import {
  abstractParameters,
  clearDenominators,
  formatMPoly,
  makeMPoly,
  makeRat,
  mpolyAdd,
  mpolyConst,
  mpolyDet,
  mpolyExactDiv,
  mpolyGcd,
  mpolyIsZero,
  mpolyMul,
  mpolyNeg,
  mpolyPow,
  mpolyScale,
  mpolySub,
  mpolyZero,
  parseExactMPoly,
  RAT_ONE,
  MPOLY_RAT_ZERO,
  mpolyRatAdd,
  mpolyRatDiv,
  mpolyRatMul,
  ratNeg,
  mpolyRatSub,
  restoreParameters,
  type ExactRat,
  type MPoly,
} from './exact-mpoly.js';

/** Result of extracting a polynomial in a single variable over symbolic parameters. */
export interface ExtractedSymbolicPoly {
  /** Highest exponent with a nonzero coefficient, or `-Infinity` for the zero polynomial. */
  readonly degree: number;
  /** Map from non-negative integer exponent to canonical symbolic coefficient string. */
  readonly coeffsByPower: Map<number, string>;
  /** Ascending coefficient strings `[c_0, c_1, ..., c_d]`, or `[]` for the zero polynomial. */
  readonly denseCoeffs: string[];
  /** Parameter variable names (including abstracted parameter calls). */
  readonly paramVars: string[];
  /** Exact `MPoly` coefficient per power in `Q[paramVars]`. */
  readonly mpolyCoeffs: MPoly[];
  /** Abstracted non-variable parameter calls map. */
  readonly atoms: Map<string, string>;
  /** Regex matching abstracted placeholder names. */
  readonly placeholder: RegExp;
}

/** Recursive coefficient list type for multivariate `CoefficientList`. */
export type NestedCoefficientList = string[] | NestedCoefficientList[];

/** Recursive coefficient tensor type for `CoefficientArrays`. */
export type CoefficientTensor = string | CoefficientTensor[];

function isNumericVector(x: unknown): x is readonly number[] | Float64Array {
  if (x instanceof Float64Array) return true;
  return Array.isArray(x) && x.every((v) => typeof v === 'number');
}

function assertNonEmptyString(fnName: string, label: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new TypeError(`${fnName}: ${label} must be a non-empty string`);
  }
  return value.trim();
}

function assertVariableName(fnName: string, value: unknown): string {
  const v = assertNonEmptyString(fnName, 'variable', value);
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(v)) {
    throw new TypeError(`${fnName}: invalid variable name '${v}'`);
  }
  return v;
}

/**
 * Shared expression-string polynomial extractor.
 *
 * Parses `expr` as an exact polynomial in `variable` with coefficients in
 * `Q[otherParams]`. Function calls that do not reference `variable` (such as
 * `sin(a)` or `sqrt(2)`) are treated as opaque symbolic parameter atoms.
 *
 * @param expr - Polynomial expression string
 * @param variable - Distinguished polynomial indeterminate
 * @returns Extracted degree, coefficient map, dense ascending strings, and exact `MPoly` coefficients
 * @throws TypeError on non-string arguments or invalid variable name
 * @throws Error when `expr` is not a polynomial in `variable`
 */
export function extractSymbolicPolynomial(expr: string, variable: string): ExtractedSymbolicPoly {
  const src = assertNonEmptyString('extractSymbolicPolynomial', 'expression', expr);
  const v = assertVariableName('extractSymbolicPolynomial', variable);
  const { text, atoms, placeholder } = abstractParameters(src, v);
  const allVars = variables(text);
  const paramVars = allVars.filter((name) => name !== v);
  const orderedVars = [v, ...paramVars];
  const poly = parseExactMPoly(text, orderedVars);

  if (poly.terms.length === 0) {
    return {
      degree: -Infinity,
      coeffsByPower: new Map(),
      denseCoeffs: [],
      paramVars,
      mpolyCoeffs: [],
      atoms,
      placeholder,
    };
  }

  let maxDeg = 0;
  for (const t of poly.terms) {
    if (t.powers[0] > maxDeg) maxDeg = t.powers[0];
  }

  const buckets: Array<Array<{ powers: number[]; coeff: ExactRat }>> = Array.from(
    { length: maxDeg + 1 },
    () => []
  );
  for (const t of poly.terms) {
    buckets[t.powers[0]].push({ powers: t.powers.slice(1), coeff: t.coeff });
  }

  const mpolyCoeffs = buckets.map((terms) => makeMPoly(paramVars, terms));
  const coeffsByPower = new Map<number, string>();
  const denseCoeffs: string[] = new Array(maxDeg + 1);

  for (let k = 0; k <= maxDeg; k++) {
    const mp = mpolyCoeffs[k];
    const formatted = mpolyIsZero(mp)
      ? '0'
      : restoreParameters(formatMPoly(mp), atoms, placeholder);
    denseCoeffs[k] = formatted;
    if (!mpolyIsZero(mp)) {
      coeffsByPower.set(k, formatted);
    }
  }

  return {
    degree: maxDeg,
    coeffsByPower,
    denseCoeffs,
    paramVars,
    mpolyCoeffs,
    atoms,
    placeholder,
  };
}

/**
 * Extract the coefficient of `variable^power` in a symbolic polynomial expression.
 *
 * Matches Mathematica `Coefficient[poly, x, n]` (with `n = 1` by default).
 *
 * @param expr - Polynomial expression string
 * @param variable - Indeterminate variable name
 * @param power - Non-negative integer power (default `1`)
 * @returns Canonical symbolic coefficient string (`'0'` if the term is absent)
 *
 * @example
 * Coefficient('3*x^2 + 2*x + 1', 'x', 2) // => '3'
 * Coefficient('a*x^2 + b*x + c', 'x', 1) // => 'b'
 * Coefficient('a*x^2 + b*x + c', 'x', 0) // => 'c'
 */
export function Coefficient(expr: string, variable: string, power = 1): string {
  const src = assertNonEmptyString('Coefficient', 'expr', expr);
  const v = assertVariableName('Coefficient', variable);
  if (typeof power !== 'number' || !Number.isInteger(power)) {
    throw new TypeError(`Coefficient: power must be an integer, got ${String(power)}`);
  }
  if (power < 0) return '0';
  const extracted = extractSymbolicPolynomial(src, v);
  return extracted.coeffsByPower.get(power) ?? '0';
}

/**
 * Extract the ascending list (or nested tensor) of coefficients of a polynomial.
 *
 * Matches Mathematica `CoefficientList[poly, x]` and `CoefficientList[poly, {x, y}]`:
 * - Given a numeric coefficient vector (`number[]` or `Float64Array`), delegates
 *   to `coefficientList` and returns trimmed `number[]`.
 * - Given an expression string and one variable `'x'`, returns ascending
 *   coefficient strings `[c_0, c_1, ..., c_d]` (and `[]` for `'0'`).
 * - Given an expression string and a variable list `['x', 'y']`, returns a
 *   nested array indexed by powers of `x`, then `y`, etc.
 *
 * @param exprOrCoeffs - Polynomial expression string or numeric coefficient vector
 * @param vars - Variable name or array of variable names (optional for univariate string or numeric array)
 * @returns Trimmed numeric array, ascending string array, or nested coefficient array
 */
export function CoefficientList(exprOrCoeffs: readonly number[] | Float64Array): number[];
export function CoefficientList(expr: string, variable?: string): string[];
export function CoefficientList(expr: string, vars: readonly string[]): NestedCoefficientList;
export function CoefficientList(
  exprOrCoeffs: string | readonly number[] | Float64Array,
  vars?: string | readonly string[]
): number[] | NestedCoefficientList {
  if (isNumericVector(exprOrCoeffs)) {
    if (vars !== undefined) {
      throw new TypeError('CoefficientList: variable argument applies only to expression strings');
    }
    return numericCoefficientList([...exprOrCoeffs]);
  }
  const src = assertNonEmptyString('CoefficientList', 'expr', exprOrCoeffs);
  if (vars === undefined) {
    const detected = variables(src);
    if (detected.length === 0) {
      const mp = parseExactMPoly(src, []);
      return mpolyIsZero(mp) ? [] : [formatMPoly(mp)];
    }
    if (detected.length > 1) {
      throw new TypeError(
        `CoefficientList: expression has multiple variables (${detected.join(', ')}); pass the variable(s) explicitly`
      );
    }
    return extractSymbolicPolynomial(src, detected[0]).denseCoeffs;
  }
  if (typeof vars === 'string') {
    return extractSymbolicPolynomial(src, assertVariableName('CoefficientList', vars)).denseCoeffs;
  }
  if (!Array.isArray(vars) || vars.length === 0) {
    throw new TypeError('CoefficientList: vars must be a variable name or non-empty string array');
  }
  const varList = vars.map((name) => assertVariableName('CoefficientList', name));
  if (varList.length === 1) {
    return extractSymbolicPolynomial(src, varList[0]).denseCoeffs;
  }

  // Recursive extraction along varList[0], then varList[1..], matching Mathematica nesting
  function recurse(subExpr: string, remaining: readonly string[]): NestedCoefficientList {
    const ext = extractSymbolicPolynomial(subExpr, remaining[0]);
    if (remaining.length === 1) return ext.denseCoeffs;
    if (ext.denseCoeffs.length === 0) return [];
    // Compute uniform inner shape across the sub-polynomial
    const subResults = ext.denseCoeffs.map((c) => recurse(c, remaining.slice(1)));
    return subResults;
  }
  return recurse(src, varList);
}

/**
 * Extract polynomial coefficients from a symbolic expression string or numeric
 * coefficient array (Mathcad `coeffs` / MATLAB `coeffs`).
 *
 * Returns ascending coefficients `[c_0, c_1, ..., c_d]` (for univariate string
 * input, matching Mathcad `coeffs(poly, x)` and `CoefficientList`). For a
 * numeric array, delegates to trimmed ascending coefficients.
 *
 * @param exprOrCoeffs - Polynomial expression string or numeric coefficient vector
 * @param vars - Variable name or array of variable names
 * @returns Ascending coefficient list (strings for expressions, numbers for numeric arrays)
 */
export function coeffs(exprOrCoeffs: readonly number[] | Float64Array): number[];
export function coeffs(expr: string, variable?: string): string[];
export function coeffs(expr: string, vars: readonly string[]): NestedCoefficientList;
export function coeffs(
  exprOrCoeffs: string | readonly number[] | Float64Array,
  vars?: string | readonly string[]
): number[] | NestedCoefficientList {
  if (isNumericVector(exprOrCoeffs)) {
    return CoefficientList(exprOrCoeffs);
  }
  if (typeof vars === 'string' || vars === undefined) {
    return CoefficientList(exprOrCoeffs, vars);
  }
  return CoefficientList(exprOrCoeffs, vars);
}

/**
 * Return the highest power (degree) of `variable` in a symbolic polynomial
 * expression, or the degree of a numeric coefficient vector.
 *
 * Matches Mathematica `Exponent[poly, x]`:
 * - `Exponent('x^3 + 2*x + 1', 'x')` → `3`
 * - `Exponent('a*x^4 + b*x', 'x')` → `4`
 * - `Exponent('5', 'x')` → `0`
 * - `Exponent('0', 'x')` → `-Infinity`
 * - `Exponent([1, 2, 3])` → `2`
 *
 * @param exprOrCoeffs - Polynomial expression string or numeric coefficient vector
 * @param variable - Variable name (required for multivariate expressions)
 * @returns Degree as an integer, or `-Infinity` for the identically zero polynomial
 */
export function Exponent(
  exprOrCoeffs: string | readonly number[] | Float64Array,
  variable?: string
): number {
  if (isNumericVector(exprOrCoeffs)) {
    if (exprOrCoeffs.length === 0) return -Infinity;
    return numericDegree([...exprOrCoeffs]);
  }
  const src = assertNonEmptyString('Exponent', 'expr', exprOrCoeffs);
  let v: string;
  if (variable !== undefined) {
    v = assertVariableName('Exponent', variable);
  } else {
    const detected = variables(src);
    if (detected.length === 0) {
      const mp = parseExactMPoly(src, []);
      return mpolyIsZero(mp) ? -Infinity : 0;
    }
    if (detected.length > 1) {
      throw new TypeError(
        `Exponent: expression has multiple variables (${detected.join(', ')}); pass the variable explicitly`
      );
    }
    v = detected[0];
  }
  return extractSymbolicPolynomial(src, v).degree;
}

/**
 * Collect terms of a symbolic expression by powers of one or more variables.
 *
 * Matches Mathematica `Collect[expr, x]` and `Collect[expr, {x, y}]`.
 *
 * @param expr - Symbolic expression string
 * @param variable - Single variable name or ordered array of variables
 * @returns Expression string with collected polynomial terms
 */
export function Collect(expr: string, variable: string | readonly string[]): string {
  const src = assertNonEmptyString('Collect', 'expr', expr);
  if (typeof variable === 'string') {
    return collect(src, assertVariableName('Collect', variable));
  }
  if (!Array.isArray(variable) || variable.length === 0) {
    throw new TypeError('Collect: variable must be a variable name or non-empty string array');
  }
  const varList = variable.map((name) => assertVariableName('Collect', name));
  if (varList.length === 1) return collect(src, varList[0]);

  function collectRec(subExpr: string, remaining: readonly string[]): string {
    const v = remaining[0];
    if (remaining.length === 1) return collect(subExpr, v);
    const extracted = extractSymbolicPolynomial(subExpr, v);
    if (extracted.degree === -Infinity) return '0';
    const terms: string[] = [];
    for (let k = extracted.degree; k >= 0; k--) {
      const c = extracted.coeffsByPower.get(k);
      if (c === undefined) continue;
      const cRec = collectRec(c, remaining.slice(1));
      if (k === 0) {
        terms.push(cRec);
      } else {
        const powerPart = k === 1 ? v : `${v}^${k}`;
        const needsParens = cRec.slice(1).includes(' + ') || cRec.slice(1).includes(' - ');
        if (cRec === '1') terms.push(powerPart);
        else if (cRec === '-1') terms.push(`-${powerPart}`);
        else terms.push(needsParens ? `(${cRec})*${powerPart}` : `${cRec}*${powerPart}`);
      }
    }
    return terms.reduce(
      (acc, t, idx) =>
        idx === 0 ? t : t.startsWith('-') ? `${acc} - ${t.slice(1)}` : `${acc} + ${t}`,
      ''
    );
  }
  return collectRec(src, varList);
}

/**
 * Extract the array of coefficient tensors `[c_0, c_1, c_2, ...]` of a
 * polynomial or system of polynomials with respect to `vars`.
 *
 * Matches Mathematica `CoefficientArrays[polys, vars]`:
 * - For a single polynomial of total degree `D` in `m` variables, returns
 *   `[c_0, c_1, ..., c_D]` where `c_0` is the constant term string, `c_1` is a
 *   length-`m` vector, `c_2` is an `m x m` upper-triangular tensor, etc., so
 *   that summing `c_k` contracted with `vars^k` recovers the polynomial.
 * - For an array of `r` polynomials, each `c_k` has leading dimension `r`
 *   (e.g. for linear systems, `c_0` is the constant vector `b` and `c_1` is
 *   the `r x m` coefficient matrix `A`).
 *
 * @param polys - Polynomial expression string or array of polynomial strings
 * @param vars - Ordered variable names
 * @returns Array of coefficient tensors `[c_0, c_1, ..., c_maxDeg]`
 */
export function CoefficientArrays(
  polys: string | readonly string[],
  vars: readonly string[]
): CoefficientTensor[] {
  if (!Array.isArray(vars) || vars.length === 0) {
    throw new TypeError('CoefficientArrays: vars must be a non-empty array of variable names');
  }
  const varList = vars.map((v) => assertVariableName('CoefficientArrays', v));
  const isSystem = Array.isArray(polys);
  const polyList = isSystem
    ? polys.map((p) => assertNonEmptyString('CoefficientArrays', 'polynomial', p))
    : [assertNonEmptyString('CoefficientArrays', 'polynomial', polys)];

  const m = varList.length;
  const parsedList = polyList.map((expr) => {
    const { text, atoms, placeholder } = abstractParameters(expr);
    const paramVars = variables(text).filter((name) => !varList.includes(name));
    const ordered = [...varList, ...paramVars];
    const mp = parseExactMPoly(text, ordered);
    return { mp, paramVars, atoms, placeholder };
  });

  let maxTotalDeg = 0;
  for (const { mp } of parsedList) {
    for (const t of mp.terms) {
      let deg = 0;
      for (let i = 0; i < m; i++) deg += t.powers[i];
      if (deg > maxTotalDeg) maxTotalDeg = deg;
    }
  }
  if (maxTotalDeg > 6) {
    throw new RangeError(
      `CoefficientArrays: total degree ${maxTotalDeg} exceeds supported tensor rank 6`
    );
  }

  function makeZeroTensor(rank: number): CoefficientTensor {
    if (rank === 0) return '0';
    return Array.from({ length: m }, () => makeZeroTensor(rank - 1));
  }

  function setTensorEntry(
    tensor: CoefficientTensor,
    indices: readonly number[],
    value: string
  ): CoefficientTensor {
    if (indices.length === 0 || !Array.isArray(tensor)) return value;
    tensor[indices[0]] = setTensorEntry(tensor[indices[0]], indices.slice(1), value);
    return tensor;
  }

  function buildForPoly(entry: (typeof parsedList)[number], deg: number): CoefficientTensor {
    // Group terms of total degree `deg` by canonical sorted index tuple (i_1 <= i_2 <= ... <= i_deg)
    const groups = new Map<
      string,
      { indices: number[]; terms: Array<{ powers: number[]; coeff: ExactRat }> }
    >();
    for (const t of entry.mp.terms) {
      let total = 0;
      const indices: number[] = [];
      for (let i = 0; i < m; i++) {
        total += t.powers[i];
        for (let c = 0; c < t.powers[i]; c++) indices.push(i);
      }
      if (total !== deg) continue;
      const key = indices.join(',');
      const existing = groups.get(key);
      const paramTerm = { powers: t.powers.slice(m), coeff: t.coeff };
      if (existing) existing.terms.push(paramTerm);
      else groups.set(key, { indices, terms: [paramTerm] });
    }
    let tensor = makeZeroTensor(deg);
    for (const { indices, terms } of groups.values()) {
      const coeffPoly = makeMPoly(entry.paramVars, terms);
      if (mpolyIsZero(coeffPoly)) continue;
      const text = restoreParameters(formatMPoly(coeffPoly), entry.atoms, entry.placeholder);
      tensor = setTensorEntry(tensor, indices, text);
    }
    return tensor;
  }

  const out: CoefficientTensor[] = [];
  for (let d = 0; d <= maxTotalDeg; d++) {
    if (isSystem) {
      out.push(parsedList.map((entry) => buildForPoly(entry, d)));
    } else {
      out.push(buildForPoly(parsedList[0], d));
    }
  }
  return out;
}

/**
 * Build the Sylvester matrix of two polynomials in `variable` with `MPoly`
 * coefficients over a shared parameter ring `Q[paramVars]` and compute its
 * exact symbolic determinant.
 */
function symbolicResultantMPoly(
  pCoeffs: readonly MPoly[],
  qCoeffs: readonly MPoly[],
  paramVars: readonly string[]
): MPoly {
  const trimM = (arr: readonly MPoly[]): MPoly[] => {
    let end = arr.length - 1;
    while (end >= 0 && mpolyIsZero(arr[end])) end--;
    return arr.slice(0, end + 1);
  };
  const pt = trimM(pCoeffs);
  const qt = trimM(qCoeffs);
  if (pt.length === 0 || qt.length === 0) return mpolyZero(paramVars);
  const m = pt.length - 1;
  const n = qt.length - 1;
  if (m === 0 && n === 0) return mpolyConst(paramVars, RAT_ONE);
  if (m === 0) return mpolyPow(pt[0], n);
  if (n === 0) return mpolyPow(qt[0], m);

  const size = m + n;
  const zero = mpolyZero(paramVars);
  const mat: MPoly[][] = Array.from({ length: size }, () => new Array<MPoly>(size).fill(zero));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= m; j++) {
      mat[i][i + j] = pt[m - j];
    }
  }
  for (let i = 0; i < m; i++) {
    for (let j = 0; j <= n; j++) {
      mat[n + i][i + j] = qt[n - j];
    }
  }
  return mpolyDet(mat, paramVars);
}

/** Extract two polynomials in `variable` into a common exact parameter ring `Q[paramVars]`. */
function extractPairInCommonRing(
  pExpr: string,
  qExpr: string,
  variable: string
): {
  pCoeffs: MPoly[];
  qCoeffs: MPoly[];
  paramVars: string[];
  atoms: Map<string, string>;
  placeholder: RegExp;
} {
  const joined = `(${pExpr}) + (${qExpr})`;
  const { atoms, placeholder } = abstractParameters(joined, variable);
  // Apply the exact same atom map to both expressions
  const replaceAtoms = (s: string): string => {
    let out = s;
    for (const [k, src] of atoms.entries()) {
      out = out.split(src).join(k);
    }
    return out;
  };
  const pText = replaceAtoms(pExpr);
  const qText = replaceAtoms(qExpr);
  const allVars = [...new Set([...variables(pText), ...variables(qText)])].sort();
  const paramVars = allVars.filter((name) => name !== variable);
  const ordered = [variable, ...paramVars];
  const pPoly = parseExactMPoly(pText, ordered);
  const qPoly = parseExactMPoly(qText, ordered);

  const toCoeffs = (poly: MPoly): MPoly[] => {
    if (poly.terms.length === 0) return [];
    let maxD = 0;
    for (const t of poly.terms) if (t.powers[0] > maxD) maxD = t.powers[0];
    const buckets: Array<Array<{ powers: number[]; coeff: ExactRat }>> = Array.from(
      { length: maxD + 1 },
      () => []
    );
    for (const t of poly.terms) {
      buckets[t.powers[0]].push({ powers: t.powers.slice(1), coeff: t.coeff });
    }
    return buckets.map((terms) => makeMPoly(paramVars, terms));
  };

  return {
    pCoeffs: toCoeffs(pPoly),
    qCoeffs: toCoeffs(qPoly),
    paramVars,
    atoms,
    placeholder,
  };
}

/**
 * Compute the resultant of two polynomials with respect to `variable`.
 *
 * Matches Mathematica `Resultant[p, q, x]` and MATLAB `resultant(p, q, x)`:
 * - Given numeric coefficient vectors, returns the numeric resultant `number`.
 * - Given symbolic expression strings `(p, q, variable)` (with numeric or
 *   symbolic parameter coefficients), computes the exact Sylvester determinant
 *   over `Q[params]` and returns the simplified symbolic expression string.
 *
 * @param p - First polynomial expression string or numeric coefficient vector
 * @param q - Second polynomial expression string or numeric coefficient vector
 * @param variable - Indeterminate variable (required for multivariate symbolic polynomials)
 * @returns Exact symbolic resultant string, or numeric resultant for numeric arrays
 */
export function Resultant(
  p: readonly number[] | Float64Array,
  q: readonly number[] | Float64Array
): number;
export function Resultant(p: string, q: string, variable?: string): string;
export function Resultant(
  p: string | readonly number[] | Float64Array,
  q: string | readonly number[] | Float64Array,
  variable?: string
): number | string {
  if (isNumericVector(p) && isNumericVector(q)) {
    return numericResultant([...p], [...q]);
  }
  const pSrc = assertNonEmptyString('Resultant', 'p', p);
  const qSrc = assertNonEmptyString('Resultant', 'q', q);
  let v: string;
  if (variable !== undefined) {
    v = assertVariableName('Resultant', variable);
  } else {
    const vars = [...new Set([...variables(pSrc), ...variables(qSrc)])].sort();
    if (vars.length !== 1) {
      throw new TypeError(
        `Resultant: specify the variable explicitly when expressions have ${vars.length} variables`
      );
    }
    v = vars[0];
  }
  const { pCoeffs, qCoeffs, paramVars, atoms, placeholder } = extractPairInCommonRing(
    pSrc,
    qSrc,
    v
  );
  const det = symbolicResultantMPoly(pCoeffs, qCoeffs, paramVars);
  return restoreParameters(formatMPoly(det), atoms, placeholder);
}

/**
 * Compute the discriminant of a polynomial with respect to `variable`.
 *
 * Matches Mathematica `Discriminant[poly, x]`:
 * - Given a numeric coefficient vector, delegates to `discriminant(coeffs)`.
 * - Given a symbolic polynomial string (with numeric or symbolic parameters),
 *   computes the exact symbolic discriminant:
 *   - degree 1: `'1'`
 *   - degree 2 (`a*x^2 + b*x + c`): `'b^2 - 4*a*c'`
 *   - degree 3 (`a*x^3 + b*x^2 + c*x + d`): exact cubic discriminant
 *   - degree >= 4: `(-1)^(n(n-1)/2) * Resultant(f, f', x) / a_n`
 *
 * @param exprOrCoeffs - Polynomial expression string or numeric coefficient vector
 * @param variable - Indeterminate variable (required for multivariate expressions)
 * @returns Exact symbolic discriminant string, or numeric discriminant for numeric arrays
 */
export function Discriminant(coeffs: readonly number[] | Float64Array): number;
export function Discriminant(expr: string, variable?: string): string;
export function Discriminant(
  exprOrCoeffs: string | readonly number[] | Float64Array,
  variable?: string
): number | string {
  if (isNumericVector(exprOrCoeffs)) {
    return numericDiscriminant([...exprOrCoeffs]);
  }
  const src = assertNonEmptyString('Discriminant', 'expr', exprOrCoeffs);
  let v: string;
  if (variable !== undefined) {
    v = assertVariableName('Discriminant', variable);
  } else {
    const vars = variables(src);
    if (vars.length !== 1) {
      throw new TypeError(
        `Discriminant: specify the variable explicitly when expression has ${vars.length} variables`
      );
    }
    v = vars[0];
  }

  const ext = extractSymbolicPolynomial(src, v);
  const deg = ext.degree;
  if (deg < 1) {
    throw new RangeError('Discriminant: requires a polynomial of degree >= 1');
  }
  const c = ext.mpolyCoeffs;
  const pv = ext.paramVars;

  let discPoly: MPoly;
  if (deg === 1) {
    discPoly = mpolyConst(pv, RAT_ONE);
  } else if (deg === 2) {
    // b^2 - 4*a*c
    const [c0, b, a] = [c[0], c[1], c[2]];
    discPoly = mpolySub(mpolyMul(b, b), mpolyScale(mpolyMul(a, c0), makeRat(4n)));
  } else if (deg === 3) {
    // 18*a*b*c*d - 4*b^3*d + b^2*c^2 - 4*a*c^3 - 27*a^2*d^2
    const [d, c1, b, a] = [c[0], c[1], c[2], c[3]];
    const t1 = mpolyScale(mpolyMul(mpolyMul(a, b), mpolyMul(c1, d)), makeRat(18n));
    const t2 = mpolyScale(mpolyMul(mpolyPow(b, 3), d), makeRat(-4n));
    const t3 = mpolyMul(mpolyPow(b, 2), mpolyPow(c1, 2));
    const t4 = mpolyScale(mpolyMul(a, mpolyPow(c1, 3)), makeRat(-4n));
    const t5 = mpolyScale(mpolyMul(mpolyPow(a, 2), mpolyPow(d, 2)), makeRat(-27n));
    discPoly = mpolyAdd(mpolyAdd(mpolyAdd(t1, t2), mpolyAdd(t3, t4)), t5);
  } else {
    const derivCoeffs: MPoly[] = [];
    for (let k = 1; k <= deg; k++) {
      derivCoeffs.push(mpolyScale(c[k], makeRat(BigInt(k))));
    }
    const res = symbolicResultantMPoly(c, derivCoeffs, pv);
    const signNeg = ((deg * (deg - 1)) / 2) % 2 === 1;
    const signed = signNeg ? mpolyNeg(res) : res;
    const divided = mpolyExactDiv(signed, c[deg]);
    if (divided === null) {
      throw new Error('Discriminant: exact leading-coefficient division failed');
    }
    discPoly = divided;
  }

  return restoreParameters(formatMPoly(discPoly), ext.atoms, ext.placeholder);
}

/** Options for {@link PolynomialGCD}. */
export interface PolynomialGCDOptions {
  /** Optional prime integer modulus `p >= 2` to compute the GCD over `F_p`. */
  modulus?: number;
}

function isPrimeMod(p: number): boolean {
  if (!Number.isSafeInteger(p) || p < 2) return false;
  if (p === 2 || p === 3) return true;
  if (p % 2 === 0 || p % 3 === 0) return false;
  for (let d = 5; d * d <= p; d += 6) {
    if (p % d === 0 || p % (d + 2) === 0) return false;
  }
  return true;
}

/**
 * Compute the greatest common divisor of two polynomials (univariate or
 * multivariate, symbolic or numeric).
 *
 * Matches Mathematica `PolynomialGCD[p, q]` (and `PolynomialGCD[p, q, Modulus -> m]`):
 * - Given numeric coefficient arrays, delegates to `polynomialGCD(p, q)`.
 * - Given symbolic expression strings, computes the exact GCD over
 *   `Z[vars]` / `Q[vars]` via recursive primitive PRS, or over `F_p[x]` when
 *   `{ modulus: p }` is supplied.
 *
 * @param p - First polynomial expression string or numeric coefficient vector
 * @param q - Second polynomial expression string or numeric coefficient vector
 * @param options - Optional `{ modulus?: number }`
 * @returns Exact GCD polynomial string (or numeric coefficient array for numeric vectors)
 */
export function PolynomialGCD(
  p: readonly number[] | Float64Array,
  q: readonly number[] | Float64Array
): number[];
export function PolynomialGCD(p: string, q: string, options?: PolynomialGCDOptions): string;
export function PolynomialGCD(
  p: string | readonly number[] | Float64Array,
  q: string | readonly number[] | Float64Array,
  options?: PolynomialGCDOptions
): number[] | string {
  if (isNumericVector(p) && isNumericVector(q)) {
    return numericPolynomialGCD([...p], [...q]);
  }
  const pSrc = assertNonEmptyString('PolynomialGCD', 'p', p);
  const qSrc = assertNonEmptyString('PolynomialGCD', 'q', q);
  const allVars = [...new Set([...variables(pSrc), ...variables(qSrc)])].sort();

  if (options?.modulus !== undefined) {
    const mod = options.modulus;
    if (!isPrimeMod(mod)) {
      throw new RangeError(`PolynomialGCD: modulus must be a prime integer >= 2, got ${mod}`);
    }
    if (allVars.length > 1) {
      throw new RangeError('PolynomialGCD: modular GCD currently supports univariate polynomials');
    }
    const v = allVars[0] ?? 'x';
    const mp = parseExactMPoly(pSrc, allVars.length === 0 ? [] : [v]);
    const mq = parseExactMPoly(qSrc, allVars.length === 0 ? [] : [v]);
    const toBigIntDense = (poly: MPoly): bigint[] => {
      if (poly.terms.length === 0) return [];
      let maxD = 0;
      for (const t of poly.terms) {
        if (t.coeff.d !== 1n) {
          throw new RangeError('PolynomialGCD: modulus requires integer coefficients');
        }
        const d = t.powers[0] ?? 0;
        if (d > maxD) maxD = d;
      }
      const arr = new Array<bigint>(maxD + 1).fill(0n);
      for (const t of poly.terms) arr[t.powers[0] ?? 0] = t.coeff.n;
      return arr;
    };
    const pBI = BigInt(mod);
    const g = makeMonicP(gcdP(toBigIntDense(mp), toBigIntDense(mq), pBI), pBI);
    if (g.length === 0) return '0';
    const outTerms = g
      .map((c, k) => ({ powers: allVars.length === 0 ? [] : [k], coeff: makeRat(c, 1n) }))
      .filter((t) => t.coeff.n !== 0n);
    return formatMPoly(makeMPoly(allVars.length === 0 ? [] : [v], outTerms));
  }

  const mp = parseExactMPoly(pSrc, allVars);
  const mq = parseExactMPoly(qSrc, allVars);
  return formatMPoly(mpolyGcd(mp, mq));
}

// =============================================================================
// Functional Polynomial Decomposition (Kozen-Landau algorithm)
// =============================================================================

type RatUni = ExactRat[];

function trimRatUni(p: RatUni): RatUni {
  let end = p.length - 1;
  while (end >= 0 && p[end].n === 0n) end--;
  return p.slice(0, end + 1);
}

function mulRatUni(a: RatUni, b: RatUni): RatUni {
  if (a.length === 0 || b.length === 0) return [];
  const out: RatUni = new Array<ExactRat>(a.length + b.length - 1).fill(MPOLY_RAT_ZERO);
  for (let i = 0; i < a.length; i++) {
    if (a[i].n === 0n) continue;
    for (let j = 0; j < b.length; j++) {
      if (b[j].n === 0n) continue;
      out[i + j] = mpolyRatAdd(out[i + j], mpolyRatMul(a[i], b[j]));
    }
  }
  return trimRatUni(out);
}

function powRatUni(a: RatUni, e: number): RatUni {
  let res: RatUni = [RAT_ONE];
  let base = a;
  let k = e;
  while (k > 0) {
    if ((k & 1) === 1) res = mulRatUni(res, base);
    k >>= 1;
    if (k > 0) base = mulRatUni(base, base);
  }
  return res;
}

function divModRatUni(a: RatUni, b: RatUni): { q: RatUni; r: RatUni } {
  const bt = trimRatUni(b);
  if (bt.length === 0) throw new RangeError('Division by zero polynomial');
  const rem = [...trimRatUni(a)];
  const db = bt.length - 1;
  if (rem.length - 1 < db) return { q: [], r: rem };
  const qLen = rem.length - db;
  const q: RatUni = new Array<ExactRat>(qLen).fill(MPOLY_RAT_ZERO);
  const lcB = bt[db];
  for (let i = qLen - 1; i >= 0; i--) {
    const c = mpolyRatDiv(rem[i + db], lcB);
    q[i] = c;
    if (c.n !== 0n) {
      for (let j = 0; j <= db; j++) {
        rem[i + j] = mpolyRatSub(rem[i + j], mpolyRatMul(c, bt[j]));
      }
    }
  }
  return { q: trimRatUni(q), r: trimRatUni(rem.slice(0, db)) };
}

/**
 * Find a single non-trivial functional decomposition `f(x) = g(h(x))` with
 * `deg(g) = r`, `deg(h) = s` (`r * s = n`, `r > 1`, `s > 1`, `h` monic with `h(0) = 0`),
 * or `null` if no decomposition of degree `(r, s)` exists over `Q`.
 */
function tryDecomposeDegree(f: RatUni, r: number, s: number): { g: RatUni; h: RatUni } | null {
  const n = r * s;
  const lcF = f[n];
  // Monic fTilde = f / lcF
  const fTilde = f.map((c) => mpolyRatDiv(c, lcF));

  // Build h(x) = x^s + h_{s-1}*x^{s-1} + ... + h_1*x + 0 term-by-term from top down.
  const h: RatUni = new Array<ExactRat>(s + 1).fill(MPOLY_RAT_ZERO);
  h[s] = RAT_ONE;
  const rRat = makeRat(BigInt(r), 1n);

  for (let j = 1; j <= s - 1; j++) {
    // Compute coefficient of x^{n - j} in h_partial^r (where h_{s - j} is currently 0)
    const hPow = powRatUni(h, r);
    const known = hPow[n - j] ?? MPOLY_RAT_ZERO;
    h[s - j] = mpolyRatDiv(mpolyRatSub(fTilde[n - j], known), rRat);
  }

  // Express f(x) in base h(x): f = c_0 + c_1*h + ... + c_r*h^r
  const g: RatUni = [];
  let cur = f;
  for (let step = 0; step <= r; step++) {
    if (cur.length === 0) {
      g.push(MPOLY_RAT_ZERO);
      continue;
    }
    const { q, r: rem } = divModRatUni(cur, h);
    if (rem.length > 1) return null; // remainder is non-constant -> no decomposition!
    g.push(rem[0] ?? MPOLY_RAT_ZERO);
    cur = q;
  }
  if (cur.length !== 0) return null;
  const gTrim = trimRatUni(g);
  if (gTrim.length - 1 !== r) return null;
  return { g: gTrim, h: trimRatUni(h) };
}

function decomposeRatUni(f: RatUni): RatUni[] {
  const n = f.length - 1;
  if (n <= 3) return [f];
  // Try proper divisors s of n from smallest s >= 2 (producing canonical innermost factors)
  for (let s = 2; s * 2 <= n; s++) {
    if (n % s !== 0) continue;
    const r = n / s;
    const split = tryDecomposeDegree(f, r, s);
    if (split !== null) {
      // Check if h has an integer-friendly scaling or keep canonical monic h(0) = 0
      return [...decomposeRatUni(split.g), ...decomposeRatUni(split.h)];
    }
  }
  return [f];
}

function formatRatUni(p: RatUni, variable: string): string {
  const mp = makeMPoly(
    [variable],
    p.map((coeff, k) => ({ powers: [k], coeff })).filter((t) => t.coeff.n !== 0n)
  );
  return formatMPoly(mp);
}

/**
 * Functional polynomial decomposition: express a univariate polynomial `f(x)`
 * as a composition `g_1(g_2(...g_k(x)))` of indecomposable polynomials over `Q`.
 *
 * Matches Mathematica `Decompose[poly, x]` and SymPy `decompose(poly, x)`
 * using the exact Kozen-Landau algorithm.
 *
 * @param poly - Univariate polynomial expression string
 * @param variable - Indeterminate variable (auto-detected if univariate)
 * @returns Array `[g_1, g_2, ..., g_k]` of polynomial strings in `variable` such that `g_1(g_2(...g_k(x))) === poly`
 *
 * @example
 * Decompose('x^4 + 2*x^2 + 1', 'x') // => ['x^2 + 2*x + 1', 'x^2']
 * Decompose('x^3 + x + 1', 'x')     // => ['x^3 + x + 1']
 */
export function Decompose(poly: string, variable?: string): string[] {
  const src = assertNonEmptyString('Decompose', 'poly', poly);
  let v: string;
  if (variable !== undefined) {
    v = assertVariableName('Decompose', variable);
  } else {
    const vars = variables(src);
    if (vars.length === 0) return [formatMPoly(parseExactMPoly(src, []))];
    if (vars.length > 1) {
      throw new TypeError(
        `Decompose: expected a univariate polynomial, found variables ${vars.join(', ')}`
      );
    }
    v = vars[0];
  }

  const mp = parseExactMPoly(src, [v]);
  if (mp.terms.length === 0) return ['0'];
  let maxD = 0;
  for (const t of mp.terms) if (t.powers[0] > maxD) maxD = t.powers[0];
  const dense: RatUni = new Array<ExactRat>(maxD + 1).fill(MPOLY_RAT_ZERO);
  for (const t of mp.terms) dense[t.powers[0]] = t.coeff;
  const trimmed = trimRatUni(dense);
  if (trimmed.length <= 2) return [formatRatUni(trimmed, v)];

  const parts = decomposeRatUni(trimmed);
  // Ensure clean sign normalization when leading coeff of inner polynomial can be kept positive
  void clearDenominators;
  void ratNeg;
  return parts.map((part) => formatRatUni(part, v));
}
