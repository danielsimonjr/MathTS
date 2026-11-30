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
const COMPLEX_INFINITY = v(
  'needs-review',
  'the result is complex infinity; mathjs and native pick different (Infinity / NaN) parts. ' +
    'C99 Annex G and NumPy return inf+nanj style values; no single right answer'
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
    'needs-review',
    'asech(-3+0i): native -1.9106i, mathjs and SymPy +1.9106i; native asech(-3) (number) gives ' +
      '+1.9106i, so the two native paths disagree (1/z turns +0i into -0i before acosh)'
  ),
  'acsc(Complex)': COMPLEX_INFINITY,
  'asec(Complex)': COMPLEX_INFINITY,
  'asec(number)': v(
    'needs-review',
    'asec(0): native 0 - inf i (C99 cacos(+inf + 0i) = +0 - i inf), mathjs 0 + inf i'
  ),
  'cot(Complex)': COMPLEX_INFINITY,
  'csc(Complex)': COMPLEX_INFINITY,
  'csch(Complex)': COMPLEX_INFINITY,
  'divide(Unit,Complex)': COMPLEX_INFINITY,
  'divideScalar(Unit,Complex)': COMPLEX_INFINITY,
  'dotDivide(Unit,Complex)': COMPLEX_INFINITY,
  'log10(Complex)': v(
    'native-wrong',
    'log10(0+0i): native -inf + NaN i, mathjs +inf + inf i; the C99 / NumPy value is -inf + 0i ' +
      '(native has the right real part, a NaN imaginary part)'
  ),
  'log2(Complex)': v(
    'native-wrong',
    'log2(0+0i): native -inf + NaN i; mathjs and C99 / NumPy give -inf + 0i'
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
    'needs-review',
    'a sparse map whose callback returns an array per element; mathjs drops the results to 0, ' +
      'native stores them (#1852 row 8: native keeps the datatype of sparse map results)'
  ),
  'parser()': v(
    'needs-review',
    'native parser() returns a plain object with the Parser methods, not an instance of the ' +
      'exported Parser class (isParser, instanceof Parser fail); the methods work'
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
    'needs-review',
    'a 2-D zeros/poles input that mathjs does not define (#1589 / plan G19); both produce ' +
      'non-finite coefficients'
  ),
  'zpk2tf(Array,Array,number)': v('needs-review', 'see zpk2tf(Array,Array)'),
  'zpk2tf(Matrix,Matrix)': v('needs-review', 'see zpk2tf(Array,Array)'),
  'zpk2tf(Matrix,Matrix,number)': v('needs-review', 'see zpk2tf(Array,Array)'),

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
    'needs-review',
    'a negative shift count; mathjs returns a value, native rejects it'
  ),
  'leftShift(bigint,bigint)': v('needs-review', 'a negative shift count; see BigNumber'),
  'rightArithShift(BigNumber,BigNumber)': v('needs-review', 'a negative shift count'),
  'rightArithShift(bigint,bigint)': v('needs-review', 'a negative shift count'),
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
