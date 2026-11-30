/**
 * Human verdicts on the signature entries that the harness cannot judge by itself.
 *
 * mathjs 15.3.0 only decides whether a capability exists. Whether a native value is right is
 * judged against NumPy / SciPy / SymPy conventions, an exact identity, or a high-precision
 * value (`docs/reports/README.md`, "Sources of truth"). A `value-differs` or `kind-differs`
 * entry is therefore never a gap by itself; it carries one of these verdicts:
 *
 * - `native-better`: native is right (or more exact) where mathjs is wrong or less exact.
 * - `native-wrong`: native is wrong; a native bug, independent of mathjs.
 * - `equivalent`: both are correct (a different but valid normalization or form).
 * - `native-stricter`: mathjs returns for an input outside the domain (a non-integer
 *   dimension, a negative count, ...); native rejects it. Not a capability gap.
 * - `by-design`: a documented decision (the reference names the doc or issue).
 * - `needs-review`: a convention question (branch cuts at signed zero, complex infinity)
 *   that no cheap check settles.
 *
 * A `native-missing` entry without a verdict is a capability gap. The gate fails when a key
 * here no longer names an entry of the baseline, so a fix also removes its verdict.
 */
export type Verdict =
  | 'native-better'
  | 'native-wrong'
  | 'equivalent'
  | 'native-stricter'
  | 'by-design'
  | 'needs-review';

export interface VerdictNote {
  readonly verdict: Verdict;
  readonly note: string;
}

const v = (verdict: Verdict, note: string): VerdictNote => ({ verdict, note });

const STAT_SPARSE = v(
  'equivalent',
  'same values; mathjs returns a SparseMatrix, native an Array for a reduction along a dimension'
);
const CONFIG_MATRIX = v(
  'equivalent',
  'same values; mathjs follows config.matrix (Matrix), native returns an Array or keeps the input storage'
);
const POLE_INFINITY = v(
  'native-better',
  'a pole at 0+0i: the value is complex infinity. Native gives inf + inf i (the reciprocal of ' +
    '0+0i, an infinity as C99 G.5.1 requires for a nonzero over zero); mathjs NaN + NaN i, which ' +
    'loses that the result is infinite'
);
const DIVIDE_BY_COMPLEX_ZERO = v(
  'equivalent',
  '(5+0i)/(0+0i): both are complex infinity. Native inf + NaN i is exactly the C99 G.5.1 ' +
    '_Cdivd recovery (copysign(inf, c)*a, copysign(inf, c)*b); mathjs gives inf + inf i'
);
const INVERSE_OF_COMPLEX_ZERO = v(
  'equivalent',
  'the argument 1/(0+0i) is complex infinity, so the result has no single real part. Native ' +
    'evaluates the C99 value at 1/0 = inf + inf i (G.6.1: casin(inf + i inf) = pi/4 + i inf, ' +
    'cacos(inf + i inf) = pi/4 - i inf); mathjs special-cases the limit along the real axis'
);
const NOT_A_FILTER = v(
  'native-stricter',
  'a non-integer dimension (0.5); mathjs returns an unusable value, native rejects it'
);
const RANDOM_DOMAIN = v(
  'native-stricter',
  'a negative bound or count; mathjs returns, native rejects the out-of-domain argument'
);
const COMPLEX_DECIMALS = v(
  'native-stricter',
  'a non-integer decimal count (0.5); mathjs (complex.js) returns ceil(x * 10^0.5) / 10^0.5, ' +
    'native rejects the count as it does for a number'
);
const KEEP_EXACT = v(
  'by-design',
  'native keeps the exact input type (plan G06 "Keep BigNumber and Fraction results", #1554)'
);

export const VERDICTS: Readonly<Record<string, VerdictNote>> = {
  // --- value-differs ------------------------------------------------------------------------
  'acot(Complex)': v(
    'native-better',
    'acot(-3+0i): native -0.3218 = atan(-1/3), the principal value SymPy gives and mathjs ' +
      'itself gives for the number -3; mathjs Complex gives pi - 0.3218'
  ),
  'acsch(Complex)': v(
    'native-better',
    'acsch(-3+0i): native -0.32745 = asinh(-1/3) (SymPy, and mathjs for the number -3); ' +
      'mathjs Complex gives -1.8184'
  ),
  'asech(Complex)': v(
    'equivalent',
    'asech(-3+0i) lies on the cut (-inf, 0]: the two values are its two edges. Native follows ' +
      'the sign of the zero (C99 Annex G): 1/(-3+0i) = -1/3 - 0i and acosh(-1/3 - 0i) = ' +
      '-1.9106i, the limit from the upper half-plane (asech(-3 + 1e-300i) = -1.9106i, checked ' +
      'against a 448-bit reference in core/tests/types/complex-reciprocal-inverses-1847.test.ts). ' +
      'mathjs, SymPy and the native number path evaluate the real -3: +1.9106i'
  ),
  'acsc(Complex)': INVERSE_OF_COMPLEX_ZERO,
  'asec(Complex)': INVERSE_OF_COMPLEX_ZERO,
  'asec(number)': v(
    'equivalent',
    'asec(0) is complex infinity on the cut: native acos(1/0) with the IEEE 1/0 = +inf, C99 ' +
      'cacos(+inf + 0i) = +0 - i inf (pinned by functions/tests/g08-inverse-special-zero.test.ts); ' +
      'mathjs gives the other edge, 0 + inf i'
  ),
  'cot(Complex)': POLE_INFINITY,
  'csc(Complex)': POLE_INFINITY,
  'csch(Complex)': POLE_INFINITY,
  'divide(Unit,Complex)': DIVIDE_BY_COMPLEX_ZERO,
  'divideScalar(Unit,Complex)': DIVIDE_BY_COMPLEX_ZERO,
  'dotDivide(Unit,Complex)': DIVIDE_BY_COMPLEX_ZERO,
  'log10(Complex)': v(
    'native-better',
    'log10(0+0i): native -inf + 0i, the C99 G.6.3.2 value clog(+0 + i0) = -inf + i0 divided by ' +
      'ln 10 (NumPy follows C99 here); mathjs +inf + inf i'
  ),
  'lgamma(Complex)': v(
    'native-better',
    'lgamma at the pole -3: native +inf (SciPy gammaln / loggamma: inf), mathjs NaN'
  ),
  'lgamma(number)': v(
    'native-better',
    'lgamma(-3): native +inf (SciPy gammaln(-3) = inf), mathjs NaN'
  ),
  'derivative(Node,SymbolNode,Object)': v(
    'equivalent',
    'd/dx(x^2 + 2x): native 2*(x + 1), mathjs 2*1*x^(2-1) + 2*1 with simplify: false; equal'
  ),
  'eigs(Array)': v(
    'equivalent',
    'same eigenvalues; native eigenvectors have unit length, mathjs returns another scale'
  ),
  'eigs(Array,Object)': v('equivalent', 'eigenvector scale differs; see eigs(Array)'),
  'eigs(Array,number)': v('equivalent', 'eigenvector scale differs; see eigs(Array)'),
  'eigs(Matrix)': v('equivalent', 'eigenvector scale differs; see eigs(Array)'),
  'eigs(Matrix,Object)': v('equivalent', 'eigenvector scale differs; see eigs(Array)'),
  'eigs(Matrix,number)': v('equivalent', 'eigenvector scale differs; see eigs(Array)'),
  'schur(Array)': v(
    'equivalent',
    'both are Schur forms of [[1,2],[3,4]] (U T U^T = A); the eigenvalue order on the diagonal differs'
  ),
  'schur(Matrix)': v('equivalent', 'both are Schur forms of 2I; the orthogonal factor differs'),
  'format(any,BigNumber)': v(
    'native-stricter',
    'a negative precision (-3); mathjs prints "00000 + i", native ignores the invalid precision'
  ),
  'format(any,number)': v(
    'native-stricter',
    'a negative precision (-3); mathjs prints "i", native ignores the invalid precision'
  ),
  'map(Matrix,function)': v(
    'native-better',
    'map(A, f)[i,j] is f(A[i,j], [i,j], A) by definition. The sample callback returns an array ' +
      '(compare(value, index) is element-wise); native stores that result, mathjs 15.3.0 tests ' +
      'it with equalScalar against 0, reads the array as zero and drops it, so its sparse map ' +
      'does not hold f values (#1852 row 8)'
  ),
  'std(Matrix,BigNumber)': STAT_SPARSE,
  'std(Matrix,BigNumber,string)': STAT_SPARSE,
  'std(Matrix,number)': STAT_SPARSE,
  'std(Matrix,number,string)': STAT_SPARSE,
  'variance(Matrix,BigNumber)': STAT_SPARSE,
  'variance(Matrix,BigNumber,string)': STAT_SPARSE,
  'variance(Matrix,number)': STAT_SPARSE,
  'variance(Matrix,number,string)': STAT_SPARSE,
  'zeta(BigNumber)': v(
    'native-better',
    'zeta(2) = pi^2/6 = 1.6449340668...; native 1.644934067, mathjs 1.644934087 (plan G18, #1585)'
  ),
  'zeta(Complex)': v(
    'native-better',
    'zeta(-3) = 1/120 = 0.0083333...; native exact to 1e-12, mathjs 0.008333334577 (G18, #1585)'
  ),
  'zeta(number)': v(
    'native-better',
    'zeta(-3) = 1/120; native 0.008333333333, mathjs 0.008333334577 (plan G18, #1585)'
  ),
  'zpk2tf(Array,Array)': v(
    'native-better',
    'the zeros/poles [[1,2],[3,4]] are 2-D: an entry [1,2] is no complex root, so the factor ' +
      '(s - root) and every coefficient it enters are undefined. Native returns NaN there (the ' +
      'IEEE value of an undefined result); mathjs 15.3.0 returns Infinity + Infinity i, a ' +
      'magnitude claim the input does not support. Native does not throw: compat matches ' +
      'mathjs through this path (compat/tests/parity/g19-zpk2tf.test.ts). SciPy zpk2tf defines ' +
      'a 2-D z as one numerator per row, which neither library implements'
  ),
  'zpk2tf(Array,Array,number)': v('native-better', 'see zpk2tf(Array,Array)'),
  'zpk2tf(Matrix,Matrix)': v('native-better', 'see zpk2tf(Array,Array)'),
  'zpk2tf(Matrix,Matrix,number)': v('native-better', 'see zpk2tf(Array,Array)'),

  // --- kind-differs -------------------------------------------------------------------------
  'atan2(SparseMatrix,Array)': v(
    'equivalent',
    'same values; native keeps the sparse storage of the first operand (#1847 row 2)'
  ),
  'atan2(SparseMatrix,BigNumber)': v('equivalent', 'same values; native keeps sparse storage'),
  'atan2(SparseMatrix,DenseMatrix)': v('equivalent', 'same values; native keeps sparse storage'),
  'atan2(SparseMatrix,number)': v('equivalent', 'same values; native keeps sparse storage'),
  'cbrt(Complex,boolean)': CONFIG_MATRIX,
  // #1860 (family D): the variadic form flattens collections and takes the array form, the NumPy
  // definition for complex data: np.var(x, ddof=1) = sum(|x - mean(x)|^2) / (n - 1), a real
  // non-negative number. variance(2, 2+i) = (1/4 + 1/4) / 1 = 0.5; mathjs gives the complex
  // sum((x - mean)^2) / (n - 1) = -0.5 + 0i, which is not a variance.
  'variance(...any)': v(
    'native-better',
    'variance(2, 2+i) is 0.5 (NumPy np.var(ddof=1) of complex data); mathjs -0.5+0i is not real-valued variance'
  ),
  'std(...any)': v(
    'native-better',
    'std(2, 2+i) is sqrt(0.5) (NumPy np.std(ddof=1)); mathjs returns 0.707i, the root of its negative "variance"'
  ),
  // #1860: a decimal count of a Complex must be an integer, as for a number (mathjs's own number
  // kernel and fix(Complex, 0.5) refuse 0.5); complex.js scales by 10^0.5, which rounds to no
  // decimal grid at all.
  'ceil(Complex,number)': COMPLEX_DECIMALS,
  'ceil(Complex,BigNumber)': COMPLEX_DECIMALS,
  'ceil(Complex,Array)': COMPLEX_DECIMALS,
  'ceil(Complex,Matrix)': COMPLEX_DECIMALS,
  'floor(Complex,number)': COMPLEX_DECIMALS,
  'floor(Complex,BigNumber)': COMPLEX_DECIMALS,
  'floor(Complex,Array)': COMPLEX_DECIMALS,
  'floor(Complex,Matrix)': COMPLEX_DECIMALS,
  'compare(BigNumber,BigNumber)': v(
    'equivalent',
    'native compare returns the number -1/0/1 for every type; mathjs returns the operand type'
  ),
  'compare(Fraction,Fraction)': v('equivalent', 'native compare returns a number; see BigNumber'),
  'compare(bigint,bigint)': v('equivalent', 'native compare returns a number; see BigNumber'),
  'conj(Fraction)': v(
    'equivalent',
    'conj(fraction(2)) is Complex 2+0i natively, the Fraction 2 in mathjs; same value'
  ),
  'im(Fraction)': v('equivalent', 'im(fraction(2)) is the number 0 natively, Fraction 0 in mathjs'),
  're(Fraction)': v('equivalent', 're(fraction(2)) is the number 2 natively, Fraction 2 in mathjs'),
  'log(bigint)': v(
    'equivalent',
    'log(2n) is a BigNumber natively, a number in mathjs; same value to 1e-9'
  ),
  'log10(bigint)': v('equivalent', 'log10(2n) is a BigNumber natively; see log(bigint)'),
  'log2(bigint)': v('equivalent', 'log2(2n) is a BigNumber natively; see log(bigint)'),
  'mean(Matrix,BigNumber)': STAT_SPARSE,
  'mean(Matrix,number)': STAT_SPARSE,
  'nthRoot(BigNumber)': v(
    'equivalent',
    'nthRoot(bignumber(0)) is BigNumber 0 natively, number 0 in mathjs; native keeps the type'
  ),
  'random(Matrix)': v('equivalent', 'random values; native returns dense, mathjs keeps sparse'),
  'random(Matrix,number)': v('equivalent', 'random values; dense vs sparse'),
  'random(Matrix,number,number)': v('equivalent', 'random values; dense vs sparse'),
  'randomInt(Matrix)': v('equivalent', 'random values; dense vs sparse'),
  'randomInt(Matrix,number)': v('equivalent', 'random values; dense vs sparse'),
  'round(BigNumber,DenseMatrix)': KEEP_EXACT,
  'round(Complex,DenseMatrix)': KEEP_EXACT,
  'round(Fraction,DenseMatrix)': KEEP_EXACT,
  'round(BigNumber,SparseMatrix)': v('equivalent', 'same values; native keeps sparse storage'),
  'round(Complex,SparseMatrix)': v('equivalent', 'same values; native keeps sparse storage'),
  'round(Fraction,SparseMatrix)': v('equivalent', 'same values; native keeps sparse storage'),
  'round(number,SparseMatrix)': v('equivalent', 'same values; native keeps sparse storage'),
  'xgcd(BigNumber,BigNumber)': CONFIG_MATRIX,
  'xgcd(bigint,bigint)': CONFIG_MATRIX,
  'xgcd(bigint,number)': CONFIG_MATRIX,
  'xgcd(number,bigint)': CONFIG_MATRIX,
  'xgcd(number,number)': CONFIG_MATRIX,

  // --- native-missing that are not capability gaps --------------------------------------------
  'max(Array,BigNumber)': NOT_A_FILTER,
  'max(Array,number)': NOT_A_FILTER,
  'max(Matrix,BigNumber)': NOT_A_FILTER,
  'max(Matrix,number)': NOT_A_FILTER,
  'min(Array,BigNumber)': NOT_A_FILTER,
  'min(Array,number)': NOT_A_FILTER,
  'min(Matrix,BigNumber)': NOT_A_FILTER,
  'min(Matrix,number)': NOT_A_FILTER,
  'sum(Array,BigNumber)': NOT_A_FILTER,
  'sum(Array,number)': NOT_A_FILTER,
  'sum(Matrix,BigNumber)': NOT_A_FILTER,
  'sum(Matrix,number)': NOT_A_FILTER,
  'randomInt(number,number)': RANDOM_DOMAIN,
  ...Object.fromEntries(
    ['Array', 'DenseMatrix', 'SparseMatrix'].map((m) => [
      `rightLogShift(BigNumber,${m})`,
      v(
        'native-stricter',
        'mathjs has no BigNumber logical shift; it returns only through its zero shortcut ' +
          '(rightLogShift(bignumber(0), M) is zeros). Native rejects BigNumber operands on purpose ' +
          '(functions/src/bitwise/rightLogShift.ts rejectBigNumberShift)'
      ),
    ])
  ),

  // --- native-throws-other ------------------------------------------------------------------
  'bin(number,BigNumber)': v(
    'native-stricter',
    'word size 0; mathjs ignores it, native rejects it'
  ),
  'bin(number,number)': v('native-stricter', 'word size 0; mathjs ignores it, native rejects it'),
  'hex(number,BigNumber)': v('native-stricter', 'word size 0; see bin'),
  'hex(number,number)': v('native-stricter', 'word size 0; see bin'),
  'oct(number,BigNumber)': v('native-stricter', 'word size 0; see bin'),
  'oct(number,number)': v('native-stricter', 'word size 0; see bin'),
  'freqz(Array,Array,number)': v(
    'native-stricter',
    'a 2-D coefficient array; native requires a vector'
  ),
  'freqz(Matrix,Matrix,number)': v('native-stricter', 'a 2-D coefficient matrix; see Array'),
  'leftShift(BigNumber,BigNumber)': v(
    'native-stricter',
    'a negative shift count: x << n is x * 2^n only for n >= 0. Python int raises ValueError ' +
      '("negative shift count") and NumPy documents no meaning for it (the C shift is undefined); ' +
      'native rejects it, mathjs returns NaN'
  ),
  'leftShift(bigint,bigint)': v(
    'native-stricter',
    'a negative shift count; see leftShift(BigNumber,BigNumber). mathjs returns the JavaScript ' +
      'BigInt result (-3n << -3n = -1n, a right shift)'
  ),
  'rightArithShift(BigNumber,BigNumber)': v(
    'native-stricter',
    'a negative shift count; see leftShift(BigNumber,BigNumber)'
  ),
  'rightArithShift(bigint,bigint)': v(
    'native-stricter',
    'a negative shift count; see leftShift(BigNumber,BigNumber). mathjs returns the JavaScript ' +
      'BigInt result (-3n >> -3n = -24n, a left shift)'
  ),
  'pickRandom(Array,Array)': v(
    'native-stricter',
    'weights with another length than the values; mathjs returns, native rejects'
  ),
  'pickRandom(Array,Array,number)': RANDOM_DOMAIN,
  'pickRandom(Array,Matrix)': v('native-stricter', 'weights length mismatch'),
  'pickRandom(Array,Matrix,number)': RANDOM_DOMAIN,
  'pickRandom(Array,number)': RANDOM_DOMAIN,
  'pickRandom(Array,number,Array)': RANDOM_DOMAIN,
  'pickRandom(Array,number,Matrix)': RANDOM_DOMAIN,
  'pickRandom(Matrix,Array)': v('native-stricter', 'weights length mismatch'),
  'pickRandom(Matrix,Array,number)': RANDOM_DOMAIN,
  'pickRandom(Matrix,Matrix)': v('native-stricter', 'weights length mismatch'),
  'pickRandom(Matrix,Matrix,number)': RANDOM_DOMAIN,
  'pickRandom(Matrix,number)': RANDOM_DOMAIN,
  'pickRandom(Matrix,number,Array)': RANDOM_DOMAIN,
  'pickRandom(Matrix,number,Matrix)': RANDOM_DOMAIN,
  'quantileSeq(Array,Array,boolean)': v(
    'native-stricter',
    'probabilities above 1 with N=true (count mode misread); native rejects'
  ),
  'quantileSeq(Array,Matrix,boolean)': v('native-stricter', 'see quantileSeq(Array,Array,boolean)'),
  'quantileSeq(Matrix,Array,boolean)': v('native-stricter', 'see quantileSeq(Array,Array,boolean)'),
  'quantileSeq(Matrix,Matrix,boolean)': v(
    'native-stricter',
    'see quantileSeq(Array,Array,boolean)'
  ),
  'random(number)': RANDOM_DOMAIN,
  'randomInt(Array,number,number)': RANDOM_DOMAIN,
  'randomInt(Matrix,number,number)': RANDOM_DOMAIN,
  'randomInt(bigint)': RANDOM_DOMAIN,
  'randomInt(bigint,bigint)': RANDOM_DOMAIN,
  'randomInt(number)': RANDOM_DOMAIN,
};
