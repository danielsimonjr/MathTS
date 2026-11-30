/**
 * Reviewed verdicts of the second native-parity pass (the first pass keeps its own in
 * `verdicts.ts`). Keys are entry keys of the pass-2 baselines; a pattern covers a family of
 * entries with one root cause (the first matching pattern wins). Verdicts:
 *
 * - `gap`: a capability mathjs has and native lacks (work package in the pass-2 report).
 * - `native-wrong`: native returns a wrong value or a broken object; evidence in the note.
 * - `native-better`: native is more correct than mathjs; evidence in the note.
 * - `equivalent`: the same mathematics in another form (order, container, representation).
 * - `equivalent-route`: no member of that name, the capability is a short composition.
 * - `by-design`: a documented decision (#1571, #1800, #1823, #1824, plan S3, G16).
 * - `native-stricter`: a deliberate native refusal (pass 1's verdict).
 * - `other-package`: belongs to a pass-2 package that runs in parallel (expression features:
 *   matrix literals and `config.matrix`, parser class, ResultSet, chain methods, `matrix()`
 *   datatype; exact result types of combinatorics / number theory).
 * - `needs-review`: a native choice that needs a decision.
 */
import type { Verdict, VerdictPattern } from './audit2.js';

const v = (verdict: string, note: string): Verdict => ({ verdict, note });

const MATRIX_LITERAL = v(
  'other-package',
  'expression matrix literals are Arrays natively under the default matrix: "Matrix" (pass-2 package "expression features")'
);
const RESULT_SET = v(
  'other-package',
  'multi-statement / trailing ";" expressions return the last value, not a ResultSet (pass-2 package "expression features")'
);
const SANDBOX = v(
  'by-design',
  'compile/evaluate/help/parser are not callable inside a native expression, even unsafe (#1824, plan S3; FORBIDDEN_FUNCTIONS in expression/src/evaluator/evaluate.ts)'
);
const CODATA = v(
  'native-better',
  'CODATA 2022 values natively, CODATA 2018 in mathjs (pass 1 verdict)'
);
const BIGINT_MIX = v(
  'gap',
  'number: "bigint": a non-integer number (pi, e) mixed with a bigint is converted to Fraction/BigNumber and throws "Cannot implicitly convert"; mathjs converts to number (numberFallback "number")'
);
const BIGINT_PROMOTE = v(
  'needs-review',
  'number: "bigint": native gives BigNumber/Fraction for non-integer results of bigint inputs (sin(2) is a BigNumber, 4.5/2 a Fraction, 3 inch has a Fraction value); mathjs gives number (numberFallback "number")'
);
const UNIT_TRIG = v(
  'gap',
  'sin/cos/tan/sec/csc/cot of an angle Unit whose value is a BigNumber (number: "BigNumber") or bigint throw "Unexpected type of angle unit value" (functions/src/typed/trigonometry.ts angle-unit path)'
);
const SIZE_ARG = v(
  'gap',
  'size / dimension arguments given as BigNumber, Fraction or bigint (what a literal is under the config) are refused: reshape([...], [2, 3]) "Invalid size for dimension", random([2, 3]) under bigint'
);
const NONNUMBER_MATRIX = v(
  'gap',
  'matrix algorithms that accept only number elements: pow(matrix, n), schur, lyap, sylvester with BigNumber or bigint entries ("DenseMatrix nested array must contain numbers", "schur: only real (number) matrices")'
);
const SET_BIGINT = v(
  'native-wrong',
  'set functions of bigint elements throw "Do not know how to serialize a BigInt" (JSON.stringify used as a set key); the sets of [1n, 2n, 3n, 4n] and [3n, 4n, 5n, 6n] are well defined'
);
const CONFIG_TYPE = v(
  'gap',
  'the result type does not follow config.number: compare(...), re/im and unary plus of a boolean/string give a number where mathjs gives the configured type (BigNumber, Fraction, bigint)'
);
const FRACTION_PRINT = v(
  'equivalent',
  'mathjs prints a Fraction constant node as "2/1"; native keeps the literal text (form only)'
);
const DATATYPE = v(
  'other-package',
  'matrix(data, format, datatype) / sparse(data, datatype) ignore the datatype argument (pass-2 package "expression features")'
);
const STRING_ADD = v(
  'gap',
  'add and multiply refuse string operands (their variadic fast paths check the type first); subtract, divide, pow and the others convert strings like mathjs'
);
const COMPARE_TEXT = v(
  'native-wrong',
  'compareText / equalText of a string and a collection are element-wise in mathjs ([1, 0, -1], [false, true, false]); native compares with the joined string "A,B,C" and returns one scalar'
);
const UNIT_FUNCTION_PARAM = v(
  'native-wrong',
  'a function-valued parameter cannot be called inside a user function: twice(func, x) = func(func(x)) gives "Undefined function func"; when the scope has a function of the same name, native calls that one instead of the argument'
);

export const EXAMPLE_VERDICTS: Readonly<Record<string, Verdict>> = {
  'eval|default|add#4: "2.3" + "4"': STRING_ADD,
  'eval|default|compareText#7: compareText("B", ["A", "B", "C"])': COMPARE_TEXT,
  'eval|default|equalText#4: equalText("B", ["A", "B", "C"])': COMPARE_TEXT,
  'eval|default|eigs#1: eigs([[1, 2, 3], [4, 5, 6], [7, 8, 9]], { precision: 1e-6, eigenvectors: false })':
    v(
      'native-better',
      'the exact eigenvalues are (15 +- sqrt(297)) / 2 and 0 (the matrix is singular); native gives -8e-16 for 0, mathjs 2e-10; the order differs'
    ),
  'eval|default|molarMass#0: molarMass': CODATA,
  'eval|default|molarMassC12#0: molarMassC12': CODATA,
  'eval|default|planckTemperature#0: planckTemperature': CODATA,
  'eval|default|sackurTetrode#0: sackurTetrode': CODATA,
  'eval|default|weakMixingAngle#0: weakMixingAngle': CODATA,
  'eval|default|version#0: version': v('by-design', '#1824 / G16: no version name natively'),
  'eval|default|partitionSelect#4: arr': v(
    'other-package',
    'the literal [5, 2, 1] is a JS Array natively and partitionSelect sorts it in place, so the scope variable changes; mathjs clones its Matrix (matrix-literal family)'
  ),
  'eval|default|schur#0: schur([[1, 0], [-4, 3]])': v(
    'native-better',
    'native T = [[1, 4], [0, 3]] is exactly upper triangular (eigenvalues 1 and 3); mathjs T has the subdiagonal -1.7e-5 (not converged)'
  ),
  'eval|default|schur#2: schur(A)': v('native-better', 'as schur#0'),
  'eval|default|setUnion#0: setUnion([1, 2, 3, 4], [3, 4, 5, 6])': v(
    'equivalent',
    'the same set; native sorts the elements, mathjs returns [1, 2, 5, 6, 3, 4]'
  ),
  'eval|default|setUnion#1: setUnion([[1, 2], [3, 4]], [[3, 4], [5, 6]])': v(
    'equivalent',
    'as setUnion#0'
  ),
  'eval|default|toBest#2: toBest(unit(0.000000123, "A"))': v(
    'by-design',
    'native toBest defaults to offset 0 (|log10| minimization, documented at core/src/types/unit/Unit.ts toBest): 0.123 uA; mathjs offset 1.2: 123 nA; { offset: 1.2 } gives the mathjs choice'
  ),
  'eval|default|forEach#1: addPet(n) = numberOfPets[n] = (numberOfPets[n] ? numberOfPets[n]:0 ) + 1;':
    RESULT_SET,
  'eval|default|sylvester#1: A = [[-1, -2], [1, 1]]; B = [[2, -1], [1, -2]]; C = [[-3, 2], [3, 0]]':
    RESULT_SET,
};

export const EXAMPLE_PATTERNS: ReadonlyArray<VerdictPattern> = [
  [/^eval\|[^|]+\|(compile|evaluate|help|parser)#/, SANDBOX],
  [
    /^eval\|default\|solveODE#/,
    v(
      'equivalent',
      "adaptive step sequences differ; y(1) of y' = -y agrees with exp(-1) to 7e-6 on both sides (the t/y container is the matrix-literal family)"
    ),
  ],
  [/^eval\|default\|/, MATRIX_LITERAL, /^kind-differs$/],
  [
    /^eval\|matrix:Array\|/,
    v(
      'equivalent',
      'under matrix: "Array" the containers agree (the default-config kind difference disappears)'
    ),
  ],
  [/^eval\|(BigNumber|bigint)\|(sin|cos|tan|atan2)#/, UNIT_TRIG],
  [/^eval\|[^|]+\|(reshape|random|randomInt)#/, SIZE_ARG],
  [/^eval\|[^|]+\|(pow#[34]|schur|lyap|sylvester)/, NONNUMBER_MATRIX],
  [/^eval\|bigint\|set(Difference|Intersect|IsSubset|SymDifference|Union)#/, SET_BIGINT],
  [
    /^eval\|bigint\|setMultiplicity#/,
    v(
      'native-better',
      'setMultiplicity(1, [1, 2, 2, 4]) is 1 and of 2 is 2; mathjs gives 0 under number: "bigint"'
    ),
  ],
  [
    /^eval\|Fraction\|squeeze#3/,
    v(
      'native-better',
      'size(squeeze(zeros(1, 1, 3))) is [3]; mathjs gives [] under number: "Fraction"'
    ),
  ],
  [
    /^eval\|BigNumber\|zeta#/,
    v(
      'native-better',
      'zeta(4) = pi^4/90 = 1.08232323371114; zeta(0.2) = -0.733920924896; zeta(-0.5) = -0.207886225077 (high-precision values): native agrees to 1e-10, mathjs is off by 1e-8 to 1e-7'
    ),
  ],
  [
    /^eval\|BigNumber\|range#4/,
    v('native-better', 'G18: range("4:10") under BigNumber includes 10 like number mode'),
  ],
  [
    /^eval\|BigNumber\|symbolicEqual#0/,
    v('native-better', 'G18: x*y and y*x are symbolically equal'),
  ],
  [/^eval\|[^|]+\|(compare#|compareText#5|unaryPlus#|re#3|im#3)/, CONFIG_TYPE],
  [/^eval\|[^|]+\|(matrix#6|sparse#2)/, DATATYPE],
  [/^eval\|Fraction\|(resolve|derivative|simplifyCore|parse|simplify|print)#/, FRACTION_PRINT],
  [
    /^eval\|Fraction\|forEach#/,
    v(
      'other-package',
      'scope object written by an assignment inside a user function (ResultSet / assignment family)'
    ),
  ],
  [
    /^eval\|[^|]+\|zpk2tf#/,
    v(
      'native-wrong',
      'zpk2tf([1, 2], [-1, -2]) under number: "bigint" / "Fraction": native coefficients contain NaN or differ; (x-1)(x-2) / ((x+1)(x+2)) has coefficients [1, -3, 2] / [1, 3, 2] exactly'
    ),
  ],
  [
    /^eval\|bigint\|(PI|pi|cos|sin|tan|rotate|rotationMatrix|expm1|LOG10E|LOG2E|atan2|qr)#/,
    BIGINT_MIX,
    /->native-/,
  ],
  [/^eval\|bigint\|/, BIGINT_PROMOTE, /->(kind|value)-differs$/],
  [
    /^eval\|Fraction\|log(10)?#4/,
    v(
      'gap',
      'log(Fraction, Fraction) with an exact result (log(10000, 10) = 4) throws "Cannot implicitly convert a Fraction to BigNumber"; mathjs returns the Fraction 4'
    ),
  ],
  [
    /^eval\|Fraction\|log#[67]/,
    v(
      'gap',
      'the log(Fraction, Fraction) family: log(1024, 2) and the following 2 ^ b fail under number: "Fraction"'
    ),
  ],
  [
    /^eval\|BigNumber\|diag#/,
    v(
      'needs-review',
      'diag(1:3) under BigNumber: native fills the off-diagonal with number 0 next to BigNumber entries (a mixed-type matrix); mathjs uses BigNumber zeros'
    ),
  ],
  [
    /^eval\|bigint\|format#3/,
    v(
      'gap',
      'format(x, precision) with a bigint precision (what 3 is under number: "bigint") is refused'
    ),
  ],
  [
    /^eval\|bigint\|hypot#3/,
    v('gap', 'hypot of a bigint collection is refused ("expects number or BigNumber values")'),
  ],
  [
    /^unsafe\|/,
    v('by-design', 'assignment and function definition need { unsafe: true } (#1824, plan S3)'),
  ],
];

export const CLASS_VERDICTS: Readonly<Record<string, Verdict>> = {
  'Chain.evaluate-then': v(
    'other-package',
    'chain methods (pass-2 package "expression features"; pass 1 listed evaluate among the 17)'
  ),
  'Complex.prototype.valueOf()': v(
    'needs-review',
    'native valueOf() is |z| (so z1 < z2 compares magnitudes); mathjs returns the string form'
  ),
  'BigNumber.prototype.valueOf()': v(
    'by-design',
    'core decimal (#1824): valueOf is the number; decimal.js returns the string'
  ),
  'BigNumber.prototype.toFraction()': v(
    'equivalent',
    'fraction(x) gives the exact Fraction 3/4; decimal.js returns [3, 4] as BigNumbers'
  ),
  'BigNumber.prototype.toFraction(100)': v(
    'gap',
    'best rational approximation with a maximum denominator (decimal.js toFraction(maxD): -1000/81); native fraction(x) is exact only'
  ),
  'BigNumber.prototype.toBinary(8)': v(
    'gap',
    'toBinary/toHex/toOctal(significantDigits): decimal.js rounds to sd digits in binary exponent notation (-0b1.100011p+3); native ignores the argument'
  ),
  'BigNumber.prototype.toHex(4)': v('gap', 'as toBinary(8)'),
  'BigNumber.prototype.toOctal(3)': v('gap', 'as toBinary(8)'),
  'DenseMatrix.prototype.rows()': v(
    'gap',
    'mathjs rows() returns the rows as matrices; native rows() is the row count (row(M, i) gives one row)'
  ),
  'DenseMatrix.prototype.toJSON()': v('equivalent', 'native omits an undefined datatype field'),
  'SparseMatrix.prototype.toJSON()': v('equivalent', 'native omits an undefined datatype field'),
  'Fraction.prototype.toJSON()': v(
    'equivalent',
    'n and d as numbers natively, strings in mathjs; both revive'
  ),
  'Fraction.prototype.gcd(fraction(1,6))': v(
    'native-wrong',
    'Fraction.prototype.gcd is a stub that returns 1n; gcd(3/4, 1/6) = gcd(3, 1) / lcm(4, 6) = 1/12 (the function gcd(a, b) gives 1/12)'
  ),
  'Fraction.prototype.simplify(0.01)': v(
    'native-wrong',
    'Fraction.prototype.simplify is a stub that returns this; fraction.js simplify(eps) gives the simplest fraction within eps: 0.3333 -> 1/3'
  ),
  'Fraction.prototype.pow(fraction(1,2))': v(
    'gap',
    '(9/4)^(1/2) = 3/2 exactly; the method throws a RangeError, the function pow(fraction(9, 4), fraction(1, 2)) returns 3/2'
  ),
  'Unit.prototype.hasBase("VELOCITY")': v(
    'native-better',
    'm/s has the dimensions of VELOCITY (LENGTH TIME^-1, mathjs BASE_UNITS.VELOCITY); mathjs returns false'
  ),
  'Unit.prototype.simplify()': v(
    'native-wrong',
    '2 N * 3 m prints as "37.449 EeV" natively (the same energy in exa-electronvolts); mathjs and SI give 6 J'
  ),
  'Unit.prototype.toBest(0.000000123 A)': v(
    'by-design',
    'native toBest default offset 0 (see the docs-examples verdict)'
  ),
  'unit.system.us.toBest': v(
    'equivalent',
    'the value 6.000000000000001 ft^2 (float round trip through m^2) is printed in full natively; mathjs formats to 14 digits'
  ),
  'unit.parse|VAR': v(
    'native-wrong',
    'unit("1.5 VAR") throws in multiplyScalar natively: the reactive volt-ampere (value i VA in mathjs) cannot be constructed'
  ),
  'unit.parse|ton': v(
    'by-design',
    'native refuses the ambiguous "ton" and asks for shortton / longton / t (a deliberate native choice)'
  ),
  'unit.parse|tons': v('by-design', 'as ton'),
};

export const CLASS_PATTERNS: ReadonlyArray<VerdictPattern> = [
  [
    /^Complex\.static\./,
    v('gap', 'Complex constants ZERO ONE I PI E EPSILON INFINITY NAN (pass 1 work package 9)'),
  ],
  [
    /^(DenseMatrix|SparseMatrix)\.static\./,
    v(
      'native-wrong',
      'the exported DenseMatrix/SparseMatrix class is not the class of matrix() results: its static diagonal / fromJSON return an instance whose isMatrix is not true'
    ),
  ],
  [
    /^BigNumber\.prototype\.(clamp|clampedTo)\(/,
    v('gap', 'clamp of BigNumbers: the function clamp takes numbers only'),
  ],
  [
    /^BigNumber\.prototype\.(dp|decimalPlaces|sd|precision)\(/,
    v(
      'gap',
      'number of decimal places / significant digits of a BigNumber: no native member or function'
    ),
  ],
  [
    /^BigNumber\.prototype\.(divToInt|dividedToIntegerBy)\(/,
    v('equivalent-route', 'fix(divide(a, b)); no single member'),
  ],
  [
    /^BigNumber\.prototype\.toNearest\(/,
    v('gap', 'round to the nearest multiple of a step: no native member or function'),
  ],
  [
    /^unit\.prefix\|.*Ah$/,
    v(
      'gap',
      'native parses "Ah" as the compound "A h", so prefixed ampere-hours (mAh, kAh, ...) are not found; mathjs defines Ah as a unit with prefixes'
    ),
  ],
  [/^unit\.prefix\|.*VAR$/, v('native-wrong', 'as unit.parse|VAR')],
  [/^unit\.prefix\|.*tons?$/, v('by-design', 'as unit.parse|ton')],
];

export const OPTION_VERDICTS: Readonly<Record<string, Verdict>> = {
  'add|strings': STRING_ADD,
  'add|string+number': STRING_ADD,
  'multiply|strings': STRING_ADD,
  'multiply|string*number': STRING_ADD,
  'compareText|array': COMPARE_TEXT,
  'equalText|array': COMPARE_TEXT,
  'eigs|complex': v('equivalent', 'the same eigenvalues +-i in another order'),
  'format|bn(1234.5678),3': v(
    'native-wrong',
    'notation "auto" with precision 3 uses fixed notation for exponents in [lowerExp, upperExp) = [-3, 5) (mathjs documented rule, and native for numbers): 1230; native prints 1.23e+3 for a BigNumber'
  ),
  'isNumeric|every kind': v('equivalent', 'isNumeric(chain) is false natively; mathjs throws'),
  'number|bin string word': v(
    'gap',
    'number("0b11111111i8"): the word-size suffix of a radix literal is not parsed (also in expressions, see syntax)'
  ),
  'pickRandom|matrix': v(
    'needs-review',
    'pickRandom(Matrix, { number }) returns an Array natively, a Matrix in mathjs'
  ),
  'randomInt|bigint': v(
    'gap',
    'randomInt(1n, 6n) returns a number natively; mathjs returns a bigint'
  ),
  'solveODE|method RK23': v(
    'native-better',
    "y(1) of y' = -y: native RK23 is within 1e-4 of exp(-1); mathjs RK23 with its default tolerances is not"
  ),
  'decomposition|lup toString': v(
    'gap',
    'decomposition results (lup, qr, slu) of a mathjs expression carry a toString() that prints L, U, p; native results print as [object Object]'
  ),
  'decomposition|qr toString': v('gap', 'as lup'),
  'decomposition|slu toString': v('gap', 'as lup'),
};

export const OPTION_PATTERNS: ReadonlyArray<VerdictPattern> = [
  [
    /^format\|cx\(/,
    v(
      'gap',
      'format(Complex, options) ignores precision and notation (exponential, engineering, bin/oct/hex): native prints the full digits'
    ),
  ],
];

export const SYNTAX_VERDICTS: Readonly<Record<string, Verdict>> = {
  'doc|higher-order#2: "twice(square, 2)"': UNIT_FUNCTION_PARAM,
  'doc|higher-order#4: "twice(f, 2)"': UNIT_FUNCTION_PARAM,
  'doc|higher-order#7: "nd(square,2)"': v(
    'native-wrong',
    'nd(f, x) = (f(x+eps) - f(x-eps))/(2 eps) with f = square at 2 is 4 (the derivative of x^2); native returns 3 because it calls the scope function f(x) = 3x instead of the parameter f'
  ),
  'doc|methods#3: "M.map(sqrt)"': v(
    'other-package',
    'M is a JS Array natively (matrix literal), so .map is Array.prototype.map, which passes 3 arguments to sqrt'
  ),
  'doc|numbers#7: "1e309"': v(
    'native-stricter',
    'pass 1: an out-of-range literal is a ParseError natively (deliberate, expression/src/parse.ts); mathjs documents Infinity'
  ),
  'doc|numbers#8: "-1e309"': v('native-stricter', 'as 1e309'),
  'doc|evaluate-in-expr#0: "evaluate(\\"2 + 3\\")"': SANDBOX,
  'doc|precedence-special#39: "E"': v('by-design', '#1571: E is e'),
  'doc|precedence-special#40: "PI"': v('by-design', '#1571: PI is pi'),
  'doc|radix#3: "0xffi8"': v(
    'native-wrong',
    "a radix literal with a word-size suffix evaluates to NaN natively (silently); 0xffi8 is -1 (two's complement in 8 bits, mathjs syntax.md)"
  ),
  'doc|radix#4: "0xffffffffi32"': v('native-wrong', 'as 0xffi8: -1'),
  'doc|radix#5: "0b1.1"': v(
    'native-wrong',
    'a fractional radix literal evaluates to NaN natively; 0b1.1 = 1.5'
  ),
  'doc|radix#6: "0o1.4"': v('native-wrong', '0o1.4 = 1 + 4/8 = 1.5; native NaN'),
  'doc|radix#7: "0x1.8"': v('native-wrong', '0x1.8 = 1 + 8/16 = 1.5; native NaN'),
  'doc|precedence-special#32: "0x1p3"': v(
    'native-wrong',
    'an invalid literal evaluates to NaN natively instead of a syntax error (mathjs: SyntaxError)'
  ),
  'doc|bigint-config#3: "0xffn"': v(
    'native-wrong',
    'an invalid literal evaluates to NaN natively instead of a syntax error (mathjs: SyntaxError)'
  ),
};

export const SYNTAX_PATTERNS: ReadonlyArray<VerdictPattern> = [
  [
    /^doc\|blocks#[0167]|^doc\|operator-table#(2|3|5|33)|^doc\|precedence-special#(22|25|26|27)/,
    RESULT_SET,
  ],
  [/^doc\|/, MATRIX_LITERAL, /^kind-differs$/],
];

export const CONFIG_VERDICTS: Readonly<Record<string, Verdict>> = {
  'tolerance|ceil(Array,number,Unit)': v(
    'native-wrong',
    'ceil([2.567 m], 2, cm) under relTol 1e-3: native 256.71 cm, exact 256.7 cm (2.567 m is 256.7 cm; the float 256.70000000000005 must snap, as it does under the default config and for ceil(256.7, 2))'
  ),
  'tolerance|ceil(Array,BigNumber,Unit)': v('native-wrong', 'as ceil(Array,number,Unit)'),
  'tolerance|expm(Matrix)': v(
    'native-better',
    'expm([[1, 2], [3, 4]])[0][0] = 51.968956198705 (SciPy expm); native 51.9689562, mathjs 51.96915977 under relTol 1e-3 (its Pade series stops at the config tolerance)'
  ),
  'probe|BigNumber|zeta(3)': v(
    'native-better',
    "zeta(3) = 1.2020569031595942854 (Apery's constant); native exact to 60 digits, mathjs off by 1.7e-8"
  ),
  'probe|matrix:Array|setUnion([1, 2], [2, 3])': v('equivalent', 'the same set in another order'),
};

export const CONFIG_PATTERNS: ReadonlyArray<VerdictPattern> = [
  [/\|(sin|cos|tan|sec|csc|cot)\(Unit\)$/, UNIT_TRIG, /->native-missing$/],
  [/\|(compare\(Unit,Unit\)|unaryPlus\((boolean|string)\))$/, CONFIG_TYPE],
  [/^Fraction\|(parse|resolve|simplify|simplifyCore|derivative)\(/, FRACTION_PRINT],
  [
    /^(BigNumber|precision:20)\|range\(string,boolean\)$/,
    v(
      'native-better',
      'range("0:3", true) includes the end (0..3) as by default; mathjs ignores includeEnd under BigNumber (G18 family)'
    ),
  ],
  [
    /^predictable\|(divide|divideScalar|dotDivide)\(Unit,Unit\)$/,
    v(
      'equivalent',
      '2 m / 2 m: native gives the dimensionless unit 1, mathjs under predictable keeps "m / m"'
    ),
  ],
  [
    /^predictable\|log(10|2)?\(bigint\)$/,
    v(
      'native-better',
      'log(0n) = -Infinity is real, so predictable has no reason to give NaN; native gives -Infinity (as a BigNumber, pass-1 kind verdict)'
    ),
  ],
  [/^probe\|[^|]+\|(cross|inv|lusolve|expm)\(/, MATRIX_LITERAL, /^kind-differs$/],
  [
    /^probe\|bigint\|(gcd|combinations)\(/,
    v('other-package', 'bigint results of number theory (pass-2 package "exact result types")'),
  ],
  [/^probe\|bigint\|zeros\(/, BIGINT_PROMOTE],
];
