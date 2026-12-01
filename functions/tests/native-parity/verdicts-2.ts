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
  'by-design',
  'a block evaluated by the typed evaluate returns its visible results: one as itself, several as an Array, none as undefined (#1880, docs/expressions/syntax.md "Multi-statement blocks"); the mathjs ResultSet is parse(text).compile().evaluate(scope), and compat evaluate returns it'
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
const BIGINT_QUOTIENT = v(
  'native-better',
  'number: "bigint": the quotient of two bigint literals is the exact Fraction natively (#1872: 2/3, 7/2, 1/4), the truncated bigint in mathjs (0n, 3n, 0n); every value computed from it (a * 3, 4/2 + 3 as a Fraction, sqrt(1/2), gamma(1/2) = sqrt(pi), lgamma(1/2)) follows'
);
const NONNUMBER_MATRIX = v(
  'gap',
  'matrix algorithms that accept only number elements: pow(matrix, n), schur, lyap, sylvester with BigNumber or bigint entries ("DenseMatrix nested array must contain numbers", "schur: only real (number) matrices")'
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
export const EXAMPLE_VERDICTS: Readonly<Record<string, Verdict>> = {
  'eval|bigint|atan2#1: angle = 60 deg in rad': v(
    'gap',
    'The radian magnitude contains pi; its finite Fraction is only an approximation.'
  ),
  'eval|default|add#4: "2.3" + "4"': STRING_ADD,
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
  [/^eval\|bigint\|(divide#[0134]|inv#2|subtract#2|SQRT1_2#1|gamma#2|lgamma#1):/, BIGINT_QUOTIENT],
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
  [
    /^eval\|[^|]+\|reshape#/,
    v(
      'by-design',
      'An exact integer dimension, including the reshape wildcard, is accepted natively.'
    ),
    /->mathjs-throws-native-returns$/,
  ],
  [
    /^eval\|(BigNumber|Fraction)\|random(Int)?#/,
    v('by-design', 'The native random functions accept exact-valued arguments for these draws.'),
    /->mathjs-throws-native-returns$/,
  ],
  [
    /^eval\|bigint\|randomInt#0:/,
    v('gap', 'randomInt returns a number for bigint bounds; the result should preserve bigint.'),
    /->kind-differs$/,
  ],
  [
    /^eval\|bigint\|(sin|cos|tan|atan2)#/,
    v(
      'by-design',
      'Trigonometry of an exact real input uses the decimal kernel and returns a BigNumber.'
    ),
    /->kind-differs$/,
  ],
  [
    /^eval\|Fraction\|(lyap#[03]|sylvester#[02]):/,
    v('native-better', 'Solve the matrix equation in exact rational arithmetic (#1875).'),
    /->mathjs-throws-native-returns$/,
  ],
  [
    /^eval\|bigint\|(lyap#[03]|sylvester#[02]):/,
    v(
      'by-design',
      'An integer-coefficient Sylvester or Lyapunov equation has a rational solution (#1875).'
    ),
    /->kind-differs$/,
  ],
  [/^eval\|[^|]+\|(pow#[34]|schur)/, NONNUMBER_MATRIX],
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
      'native-better',
      'forEach(["Dog","Cat","Cat"], addPet) under number: "Fraction": the condition of addPet is a Fraction, which mathjs refuses ("Unsupported type of condition"), so its counts stop at 1; native tests the Fraction and counts Cat 2, Dog 1 (the default-config result)'
    ),
  ],
  [
    /^eval\|[^|]+\|zpk2tf#/,
    v(
      'native-better',
      'zpk2tf([1, 2], [-1, -2]): (x-1)(x-2) / ((x+1)(x+2)) has the coefficients [1, -3, 2] / [1, 3, 2] exactly. Native expands bigint, Fraction and BigNumber roots in their own type and gives exactly that (#1878); mathjs gives Infinity coefficients under bigint and Fraction, refuses a non-number gain, and turns BigNumber roots into Complex numbers. Complex roots take the Complex route on both sides'
    ),
  ],
  [
    /^eval\|bigint\|hypot#3/,
    v(
      'native-better',
      'hypot([3, 4, 5]) = sqrt(9 + 16 + 25) = sqrt(50) = 7.0710678118654752...; native gives that (a BigNumber, as hypot(3n, 4n, 5n)), mathjs gives 5 under number: "bigint"'
    ),
  ],
  [
    /^eval\|bigint\|(PI|pi|cos|sin|tan|rotate|rotationMatrix|expm1|LOG10E|LOG2E|atan2|qr)#/,
    BIGINT_MIX,
    /->native-/,
  ],
  [
    /^eval\|bigint\|(combinations#0|combinationsWithRep#0|gcd#0|gcd#1|gcd#2|lcm#0|lcm#1|lcm#2|multinomial#0|multinomial#1|permutations#0|permutations#1|rightLogShift#0|rightLogShift#2|xgcd#1):/,
    v('by-design', 'Integer arithmetic and combinatorial selections preserve bigint. (#1875)'),
    /^ok->kind-differs$/,
  ],
  [
    /^eval\|bigint\|(bellNumbers#0|bellNumbers#1|composition#0):/,
    v('gap', 'Bell numbers and compositions should count with bigint. (#1875)'),
    /^ok->kind-differs$/,
  ],
  [
    /^eval\|bigint\|(E#2|LN10#1|LN2#1|acot#2|acoth#0|acsc#0|arg#1|asec#2|cbrt#0|cbrt#2|cot#0|cot#1|coth#0|coth#1|csc#0|csc#1|csch#0|csch#1|e#2|expm1#0|expm1#2|hypot#0|hypot#2|log#4|log#5|log#6|log#7|log10#1|log10#3|log10#4|log1p#3|log1p#4|log2#1|log2#2|nthRoot#1|nthRoot#2|round#4|round#5|sec#0|sec#1|sech#0|sech#1):/,
    v('by-design', 'Real approximations on promoted bigint inputs use BigNumber. (#1875)'),
    /^ok->kind-differs$/,
  ],
  [
    /^eval\|bigint\|(ctranspose#1|ctranspose#2|divide#2|divide#5|equal#3|intersect#0|larger#3|largerEq#3|pinv#2|smaller#3|smallerEq#3|subtract#0|subtract#1|subtract#4|transpose#1|unequal#3):/,
    v('by-design', 'Exact rational arithmetic and collection elements preserve Fraction. (#1875)'),
    /^ok->kind-differs$/,
  ],
  [
    /^eval\|bigint\|(add#3|cbrt#6|multiply#4|range#5|splitUnit#0|to#0|to#2|toBest#0|toBest#1|toBest#3|toBest#4|unit#1):/,
    v('by-design', 'Unit arithmetic preserves exact rational magnitudes. (#1875)'),
    /^ok->kind-differs$/,
  ],
  [
    /^eval\|bigint\|(clone#2):/,
    v('gap', 'Degree conversion requires an approximate irrational scale. (#1875)'),
    /^ok->kind-differs$/,
  ],
  [
    /^eval\|bigint\|(identity#0|identity#1|ones#0|ones#1|squeeze#0|squeeze#2|zeros#0|zeros#1):/,
    v(
      'by-design',
      'Native collection initializers preserve bigint dimension operands in their zero and one entries (#1875).'
    ),
    /^ok->kind-differs$/,
  ],
  [
    /^eval\|bigint\|(mad#0|mad#1|median#0|median#1|quantileSeq#2):/,
    v(
      'gap',
      'Order statistics should preserve bigint selections and exact rational interpolation. (#1875)'
    ),
    /^ok->kind-differs$/,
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
    /^unsafe\|/,
    v('by-design', 'assignment and function definition need { unsafe: true } (#1824, plan S3)'),
  ],
];

export const CLASS_VERDICTS: Readonly<Record<string, Verdict>> = {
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
  'Unit.prototype.hasBase("VELOCITY")': v(
    'native-better',
    'm/s has the dimensions of VELOCITY (LENGTH TIME^-1, mathjs BASE_UNITS.VELOCITY); mathjs returns false'
  ),
  'Unit.prototype.toBest(0.000000123 A)': v(
    'by-design',
    'native toBest default offset 0 (see the docs-examples verdict)'
  ),
  'unit.parse|ton': v(
    'by-design',
    '"ton" names several masses: mathjs reads it as the US short ton (2000 lb = 907.18474 kg), but it is also the UK long ton (2240 lb = 1016.0469088 kg) and, in most of the world, the metric tonne (1000 kg). Native refuses it with an AmbiguousUnitError that names the readings; each is a native unit (shortton, longton, t / tonne), so the capability is there under an unambiguous name'
  ),
  'unit.parse|tons': v('by-design', 'as ton'),
};

export const CLASS_PATTERNS: ReadonlyArray<VerdictPattern> = [
  [
    /^Complex\.static\./,
    v('gap', 'Complex constants ZERO ONE I PI E EPSILON INFINITY NAN (pass 1 work package 9)'),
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
    /^unit\.prefix\|.*tons?$/,
    v(
      'by-design',
      'a prefixed ton is as ambiguous as the ton: mathjs reads kton as 1000 short tons (907 184.74 kg), but a kiloton is also 1000 metric tonnes (kt, 1e6 kg) and, most often, the energy of 1000 t of TNT (4.184e12 J). Native refuses it with an AmbiguousUnitError naming kt, 1000 shortton and 1000 longton (#1877); the masses are native units (kt, Mt, shortton, longton)'
    ),
  ],
];

export const OPTION_VERDICTS: Readonly<Record<string, Verdict>> = {
  'add|strings': STRING_ADD,
  'add|string+number': STRING_ADD,
  'multiply|strings': STRING_ADD,
  'multiply|string*number': STRING_ADD,
  'eigs|complex': v('equivalent', 'the same eigenvalues +-i in another order'),
  'format|bn(1234.5678),3': v(
    'native-wrong',
    'notation "auto" with precision 3 uses fixed notation for exponents in [lowerExp, upperExp) = [-3, 5) (mathjs documented rule, and native for numbers): 1230; native prints 1.23e+3 for a BigNumber'
  ),
  'isNumeric|every kind': v('equivalent', 'isNumeric(chain) is false natively; mathjs throws'),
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
  'doc|bigint-config#2: "7 / 2"': BIGINT_QUOTIENT,
  'doc|numbers#7: "1e309"': v(
    'native-stricter',
    'pass 1: an out-of-range literal is a ParseError natively (deliberate, expression/src/parse.ts); mathjs documents Infinity'
  ),
  'doc|numbers#8: "-1e309"': v('native-stricter', 'as 1e309'),
  'doc|evaluate-in-expr#0: "evaluate(\\"2 + 3\\")"': SANDBOX,
  'doc|precedence-special#39: "E"': v('by-design', '#1571: E is e'),
  'doc|precedence-special#40: "PI"': v('by-design', '#1571: PI is pi'),
};

export const SYNTAX_PATTERNS: ReadonlyArray<VerdictPattern> = [
  [
    /^doc\|blocks#[0167]|^doc\|operator-table#(2|3|5|33)|^doc\|precedence-special#(22|25|26|27)/,
    RESULT_SET,
  ],
  [/^doc\|/, MATRIX_LITERAL, /^kind-differs$/],
];

export const CONFIG_VERDICTS: Readonly<Record<string, Verdict>> = {
  'tolerance|expm(Matrix)': v(
    'native-better',
    'expm([[1, 2], [3, 4]])[0][0] = 51.968956198705 (SciPy expm); native 51.9689562, mathjs 51.96915977 under relTol 1e-3 (its Pade series stops at the config tolerance)'
  ),
  'probe|BigNumber|zeta(3)': v(
    'native-better',
    "zeta(3) = 1.2020569031595942854 (Apery's constant); native exact to 60 digits, mathjs off by 1.7e-8"
  ),
  'probe|matrix:Array|setUnion([1, 2], [2, 3])': v('equivalent', 'the same set in another order'),
  'probe|bigint|7 / 2': BIGINT_QUOTIENT,
};

export const CONFIG_PATTERNS: ReadonlyArray<VerdictPattern> = [
  [
    /^tolerance\|ceil\((Array|Matrix)(,number|,BigNumber)?,Unit\)$/,
    v(
      'native-better',
      'ceil of [2.567 m, 3.123 m] to whole centimetres is [257 cm, 313 cm] (ceil(312.3) = 313). Native rounds the exact value of a unit in the target unit, so the comparison tolerance does not enter (#1877); mathjs under relTol 1e-3 takes 312.3 as "nearly equal" to 312 and gives 312 cm, a ceiling below the value'
    ),
  ],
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
  [
    /^probe\|bigint\|zeros\(2\)$/,
    v(
      'by-design',
      'Native collection initializers preserve bigint dimension operands in their zero and one entries (#1875).'
    ),
  ],
];
