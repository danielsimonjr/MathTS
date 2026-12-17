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
// The `native-stricter` verdicts below were reviewed again for #1860 under one test: is the
// mathjs result mathematically meaningful and well defined? Where it was (nested pickRandom
// weights, zero picks), native now computes it and the entry is gone. Every remaining one names the
// mathematical reason, and what NumPy or SciPy document for the same input where that is known.
const NOT_A_FILTER = v(
  'native-stricter',
  'a non-integer dimension (0.5): an axis of an array is an integer index, so a reduction along ' +
    'axis 0.5 has no meaning, and mathjs returns an array of undefined. NumPy documents axis as ' +
    'None, an int or a tuple of ints'
);
const NEGATIVE_PICKS = v(
  'native-stricter',
  'a negative number of picks (-3): a sample has a non-negative size, and mathjs returns an ' +
    'empty array for -3. NumPy Generator.choice(a, size=-3) raises ValueError (negative ' +
    'dimensions). Zero picks is the empty sample, which native returns, as NumPy does'
);
const EMPTY_INTEGER_RANGE = v(
  'native-stricter',
  'randomInt(min, max) draws from the half-open [min, max) of integers; min = max = 2 leaves no ' +
    'integer to draw, and mathjs returns min, which is outside the interval. NumPy ' +
    'Generator.integers(low, high) documents the same half-open interval and raises ValueError ' +
    'for high <= low'
);
const NEGATIVE_INTEGER_BOUND = v(
  'native-stricter',
  'randomInt(max) draws from [0, max); max = -3 leaves no integer to draw, and mathjs returns a ' +
    'value outside that set. NumPy Generator.integers(-3) (one bound, read as [0, -3)) raises ' +
    'ValueError'
);
const COMPLEX_DECIMALS = v(
  'native-stricter',
  'a non-integer decimal count (0.5): rounding to n decimals is rounding to the grid 10^-n, which ' +
    'needs an integer n; complex.js returns ceil(x * 10^0.5) / 10^0.5, a grid of no decimal ' +
    'digits, and native rejects the count as it does for a number. NumPy documents the decimals ' +
    'of numpy.around as an int'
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
      'against a 448-bit reference in core/tests/types/complex/complex-reciprocal-inverses-1847.test.ts). ' +
      'mathjs, SymPy and the native number path evaluate the real -3: +1.9106i'
  ),
  'acsc(Complex)': INVERSE_OF_COMPLEX_ZERO,
  'asec(Complex)': INVERSE_OF_COMPLEX_ZERO,
  'asec(number)': v(
    'equivalent',
    'asec(0) is complex infinity on the cut: native acos(1/0) with the IEEE 1/0 = +inf, C99 ' +
      'cacos(+inf + 0i) = +0 - i inf (pinned by functions/tests/trigonometry/g08-inverse-special-zero.test.ts); ' +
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
    'a negative precision (-3): the precision is a count of significant digits, a positive ' +
      'integer; mathjs prints "00000 + i" for 2+i, which is not the value, and native ignores the ' +
      'count. NumPy format_float_positional documents precision as a non-negative integer'
  ),
  'format(any,number)': v(
    'native-stricter',
    'a negative precision (-3); mathjs prints "i" for 2+i, which drops the real part; see ' +
      'format(any,BigNumber)'
  ),
  'map(Matrix,Array,...Array|Matrix|function)': v(
    'native-better',
    'Elementwise addition includes implicit zeros, as in NumPy. With a sparse first operand, ' +
      'MathJS 15.3.0 loses the computed entries and returns zeros; native retains the values.'
  ),
  'map(Matrix,Matrix,...Array|Matrix|function)': v(
    'native-better',
    'Elementwise addition includes implicit zeros, as in NumPy. With a sparse first operand, ' +
      'MathJS 15.3.0 loses the computed entries and returns zeros; native retains the values.'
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
      'mathjs through this path (compat/tests/dispatch/unary-and-numeric/g19-zpk2tf.test.ts). SciPy zpk2tf defines ' +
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
  'divide(bigint,bigint)': v(
    'native-better',
    'divide(3n, 2n) is the exact Fraction 3/2 natively (#1872), the truncated 1n in mathjs: 3/2 is not 1. Integer division is floorDivide'
  ),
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
  'randomInt(number,number)': v(
    'native-stricter',
    'non-integer bounds (0.5, 0.5): randomInt draws integers from [min, max), and [0.5, 0.5) holds ' +
      'none; mathjs returns 0, which is outside the interval. NumPy Generator.integers takes ' +
      'integer bounds'
  ),
  ...Object.fromEntries(
    ['Array', 'DenseMatrix', 'SparseMatrix'].map((m) => [
      `rightLogShift(BigNumber,${m})`,
      v(
        'native-stricter',
        'a logical right shift fills zeros into the top of a fixed-width word (JavaScript >>> on ' +
          '32 bits); a BigNumber has no word width, so x >>> n has no value for it except at x = 0, ' +
          'the one case mathjs returns (through its zero shortcut, zeros of the matrix shape). ' +
          'NumPy defines right_shift only for fixed-width integer dtypes. Native rejects BigNumber ' +
          'operands (functions/src/bitwise/rightLogShift.ts rejectBigNumberShift)'
      ),
    ])
  ),

  // --- native-throws-other ------------------------------------------------------------------
  'bin(number,BigNumber)': v(
    'native-stricter',
    "word size 0: the word size is the number of bits of the two's complement word, and a word " +
      'of 0 bits holds no value; mathjs reads the 0 as "no word size" (a falsy option) and prints ' +
      '0b0, native rejects it'
  ),
  'bin(number,number)': v('native-stricter', 'word size 0; see bin(number,BigNumber)'),
  'hex(number,BigNumber)': v('native-stricter', 'word size 0; see bin(number,BigNumber)'),
  'hex(number,number)': v('native-stricter', 'word size 0; see bin(number,BigNumber)'),
  'oct(number,BigNumber)': v('native-stricter', 'word size 0; see bin(number,BigNumber)'),
  'oct(number,number)': v('native-stricter', 'word size 0; see bin(number,BigNumber)'),
  'freqz(Array,Array,number)': v(
    'native-stricter',
    'a 2-D coefficient array: the frequency response B(e^jw) / A(e^jw) of one filter takes ' +
      'coefficient vectors. mathjs computes nothing here: with N = 0 points it returns empty h ' +
      'and w, and with N = 4 it throws "Matrix must be square". SciPy freqz reads an N-D b as a ' +
      'batch of filters along the first axis, a contract mathjs does not have'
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
  'pickRandom(Array,Array,number)': NEGATIVE_PICKS,
  'pickRandom(Array,Matrix,number)': NEGATIVE_PICKS,
  'pickRandom(Array,number)': NEGATIVE_PICKS,
  'pickRandom(Array,number,Array)': NEGATIVE_PICKS,
  'pickRandom(Array,number,Matrix)': NEGATIVE_PICKS,
  'pickRandom(Matrix,Array,number)': NEGATIVE_PICKS,
  'pickRandom(Matrix,Matrix,number)': NEGATIVE_PICKS,
  'pickRandom(Matrix,number)': NEGATIVE_PICKS,
  'pickRandom(Matrix,number,Array)': NEGATIVE_PICKS,
  'pickRandom(Matrix,number,Matrix)': NEGATIVE_PICKS,
  'quantileSeq(Array,Array,boolean)': v(
    'native-stricter',
    'the probability 2 is outside [0, 1]: the p-quantile is defined only for p in [0, 1], and ' +
      'mathjs returns undefined for it. NumPy quantile raises ValueError for q outside [0, 1]'
  ),
  'quantileSeq(Array,Matrix,boolean)': v('native-stricter', 'see quantileSeq(Array,Array,boolean)'),
  'quantileSeq(Matrix,Array,boolean)': v('native-stricter', 'see quantileSeq(Array,Array,boolean)'),
  'quantileSeq(Matrix,Matrix,boolean)': v(
    'native-stricter',
    'see quantileSeq(Array,Array,boolean)'
  ),
  'random(number)': v(
    'native-stricter',
    'random(max) is uniform on [0, max); max = -3 gives an empty interval, and mathjs draws from ' +
      '(-3, 0] instead. NumPy documents Generator.uniform(low, high) with high < low as officially ' +
      'undefined'
  ),
  'randomInt(Array,number,number)': EMPTY_INTEGER_RANGE,
  'randomInt(Matrix,number,number)': EMPTY_INTEGER_RANGE,
  'randomInt(bigint)': NEGATIVE_INTEGER_BOUND,
  'randomInt(bigint,bigint)': EMPTY_INTEGER_RANGE,
  'randomInt(number)': NEGATIVE_INTEGER_BOUND,
};
