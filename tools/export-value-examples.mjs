/** Runnable examples for values and operations with a public named import. */
export const valueExamples = {};

function example(key, caption, input, output) {
  valueExamples[key] = { caption, input, output };
}

function show(key, caption, expression, output) {
  example(key, caption, `console.log(${expression});`, output);
}

example(
  'core/ObjectWrappingMap',
  'Write through the map and read the same value on the original object.',
  `const point = { x: 3, y: 4 };
const coordinates = new ObjectWrappingMap(point);
coordinates.set('x', 8);
console.log(point.x);`,
  '8'
);
example(
  'core/PartitionedMap',
  'Keep a local variable separate from a shared coefficient.',
  `const shared = new Map([['scale', 3]]);
const local = new Map([['x', 2]]);
const scope = new PartitionedMap(shared, local, new Set(['x']));
scope.set('x', 5);
console.log(scope.get('scale'), local.get('x'));`,
  '3 5'
);
example(
  'core/Dual',
  'Evaluate x² and its derivative at x = 3.',
  `const x = new Dual(3, 1);
const y = x.square();
console.log(y.value, y.deriv);`,
  '9 6'
);
show('core/VERSION', 'Read the installed core release.', 'VERSION');
show(
  'core/Range',
  'List the odd integers below eight.',
  "new Range(1, 8, 2).toArray().join(', ')",
  '1, 3, 5, 7'
);
show(
  'core/MACHINE_EPSILON',
  'Step from one to the next larger double.',
  '1 + MACHINE_EPSILON',
  '1.0000000000000002'
);
show(
  'core/TAU',
  'Find the circumference of a circle of radius three.',
  '(3 * TAU).toFixed(3)',
  '18.850'
);
show(
  'core/BASE_UNITS',
  'Check that the metre is a base unit.',
  "Object.hasOwn(BASE_UNITS, 'm')",
  'true'
);
show(
  'core/DERIVED_UNITS',
  'Check for the newton, the SI unit of force.',
  "Object.hasOwn(DERIVED_UNITS, 'N')",
  'true'
);
show(
  'core/SI_PREFIXES',
  'Find the factor represented by the kilo prefix.',
  'SI_PREFIXES.k',
  '1000'
);
show(
  'core/CURRENCY_META',
  'Check whether the euro has a currency entry.',
  "Object.hasOwn(CURRENCY_META, 'EUR')",
  'true'
);
show('core/UNIT_ALIASES', 'Look up the degree Celsius spelling.', "UNIT_ALIASES['°C']", 'degC');
show(
  'core/scipyConstants',
  'Look up the speed of light in vacuum in metres per second.',
  "scipyConstants.value('speed of light in vacuum')",
  '299792458'
);
show(
  'core/physical_constants',
  'Inspect the value, unit and uncertainty of the speed of light.',
  "physical_constants['speed of light in vacuum'].join(', ')",
  '299792458, m s^-1, 0'
);
show(
  'core/DUAL_UNARY_RULES',
  'Check whether the exponential has a differentiation rule.',
  "Object.hasOwn(DUAL_UNARY_RULES, 'exp')",
  'true'
);

const constants = {
  E: [
    'Compute the growth factor for two periods of continuous growth at unit rate.',
    '(x ** 2).toFixed(4)',
    '7.3891',
  ],
  LN2: ['Find the natural logarithm of eight.', '(3 * x).toFixed(5)', '2.07944'],
  LN10: ['Find the natural logarithm of one hundred.', '(2 * x).toFixed(5)', '4.60517'],
  LOG2E: [
    'Express the natural logarithm of seven in base two.',
    '(Math.log(7) * x).toFixed(4)',
    '2.8074',
  ],
  LOG10E: [
    'Convert the natural logarithm of one thousand to base ten.',
    '(Math.log(1000) * x).toFixed(2)',
    '3.00',
  ],
  PHI: [
    'Check the defining identity for the golden ratio.',
    'Math.abs(x ** 2 - x - 1) < 1e-12',
    'true',
  ],
  SQRT1_2: ['Project a length of ten onto an axis at 45 degrees.', '(10 * x).toFixed(3)', '7.071'],
  SQRT2: ['Find the diagonal of a square with side length five.', '(5 * x).toFixed(3)', '7.071'],
};
for (const [key, [caption, operation, output]] of Object.entries(constants)) {
  for (const pkg of ['assembly', 'core', 'compat']) {
    const name = pkg === 'compat' && ['E', 'PHI'].includes(key) ? key.toLowerCase() : key;
    const arg = pkg === 'assembly' ? name + '.value' : name;
    show(pkg + '/' + name, caption, operation.replace(/\bx\b/g, arg), output);
  }
}

const metricPrefixes = {
  quecto: -30,
  ronto: -27,
  yocto: -24,
  zepto: -21,
  atto: -18,
  femto: -15,
  pico: -12,
  nano: -9,
  micro: -6,
  milli: -3,
  centi: -2,
  deci: -1,
  deka: 1,
  hecto: 2,
  kilo: 3,
  mega: 6,
  giga: 9,
  tera: 12,
  peta: 15,
  exa: 18,
  zetta: 21,
  yotta: 24,
  ronna: 27,
  quetta: 30,
};
for (const [prefix, exponent] of Object.entries(metricPrefixes)) {
  show(
    'core/' + prefix,
    `Convert three ${prefix}metres to metres.`,
    `(3 * ${prefix}).toExponential(1)`,
    `3.0e${exponent > 0 ? '+' : ''}${exponent}`
  );
}
for (const [index, prefix] of [
  'kibi',
  'mebi',
  'gibi',
  'tebi',
  'pebi',
  'exbi',
  'zebi',
  'yobi',
].entries()) {
  show(
    'core/' + prefix,
    `Convert two ${prefix}bytes to an exact number of bytes.`,
    `(2n * BigInt(${prefix})).toString()`,
    (2n * 1024n ** BigInt(index + 1)).toString()
  );
}

const conversions = {
  barrel: ['oil barrels', 'cubic metres', '0.317975'],
  bbl: ['oil barrels', 'cubic metres', '0.317975'],
  blob: ['blobs', 'kilograms', '350.254'],
  Btu_th: ['thermochemical British thermal units', 'joules', '2108.70'],
  calorie_IT: ['International Table calories', 'joules', '8.37360'],
  carat: ['metric carats', 'kilograms', '0.000400000'],
  fermi: ['fermis', 'metres', '2.00000e-15'],
  fluid_ounce_imp: ['imperial fluid ounces', 'cubic metres', '0.0000568261'],
  gallon_imp: ['imperial gallons', 'cubic metres', '0.00909218'],
  mach: ['times the standard speed of sound', 'metres per second', '681.000'],
  micron: ['microns', 'metres', '0.00000200000'],
  mmHg: ['millimetres of mercury', 'pascals', '266.645'],
  nautical_mile: ['nautical miles', 'metres', '3704.00'],
  slug: ['slugs', 'kilograms', '29.1878'],
  survey_foot: ['US survey feet', 'metres', '0.609601'],
  survey_mile: ['US survey miles', 'metres', '3218.69'],
  ton_TNT: ['tonnes of TNT equivalent', 'joules', '8.36800e+9'],
  troy_ounce: ['troy ounces', 'kilograms', '0.0622070'],
  troy_pound: ['troy pounds', 'kilograms', '0.746483'],
};
for (const [name, [from, to, output]] of Object.entries(conversions)) {
  show('core/' + name, `Convert two ${from} to ${to}.`, `(2 * ${name}).toPrecision(6)`, output);
}
for (const [name, value] of Object.entries({ ONE: '1', NEG_ONE: '-1', ZERO: '0' })) {
  for (const type of ['BIGNUMBER', 'COMPLEX', 'FRACTION']) {
    const symbol = type + '_' + name;
    show(
      'core/' + symbol,
      'Write this constant as a string without coercing it to a JavaScript number.',
      `${symbol}.toString()`,
      value
    );
  }
}
for (const [name, value] of Object.entries({ HALF: '1/2', QUARTER: '1/4', THIRD: '1/3' })) {
  show(
    'core/FRACTION_' + name,
    'Recover the exact numerator and denominator.',
    `FRACTION_${name}.toFraction()`,
    value
  );
}
for (const [name, value] of Object.entries({
  E: '2.71828183',
  LN2: '0.69314718',
  LN10: '2.30258509',
})) {
  show(
    'core/BIGNUMBER_' + name,
    'Round the high-precision value to eight decimal places.',
    `BIGNUMBER_${name}.toFixed(8)`,
    value
  );
}

show(
  'arithmetic/degreeRad',
  'Convert a right angle to radians.',
  '90 * degreeRad',
  '1.5707963267948966'
);
show(
  'arithmetic/goldenAngle',
  'Express the golden angle in degrees.',
  '(goldenAngle * 180 / Math.PI).toFixed(3)',
  '137.508'
);
show(
  'arithmetic/eulerGamma',
  'Estimate the thousandth harmonic number using its first two asymptotic terms.',
  '(Math.log(1000) + eulerGamma).toFixed(5)',
  '7.48497'
);
show(
  'arithmetic/glaisher',
  'Find the natural logarithm of the Glaisher–Kinkelin constant.',
  'Math.log(glaisher).toFixed(6)',
  '0.248754'
);
show(
  'arithmetic/khinchin',
  'Round the typical geometric mean of continued fraction coefficients.',
  'khinchin.toFixed(6)',
  '2.685452'
);
show(
  'arithmetic/complexInfinity',
  'Inspect the direction of an unsigned complex infinity.',
  'String(complexInfinity.direction)',
  'null'
);
show(
  'arithmetic/undefinedValue',
  'Distinguish the mathematical sentinel from JavaScript undefined.',
  'undefinedValue === undefined',
  'false'
);
show(
  'arithmetic/indeterminate',
  'Check the numeric coercion of an indeterminate result.',
  'Number.isNaN(Number(indeterminate))',
  'true'
);

// WebAssembly exports constants as globals, and uses row-major, interleaved
// or constant-first arrays depending on the operation.
show(
  'assembly/PI',
  'Find the area of a disc with radius two.',
  '(PI.value * 2 ** 2).toFixed(4)',
  '12.5664'
);
show(
  'assembly/EPSILON',
  'Inspect the precision of the WebAssembly kernel.',
  'EPSILON.value',
  '2.220446049250313e-16'
);
show(
  'assembly/memory',
  'Count the currently allocated 64 KiB memory pages.',
  'memory.buffer.byteLength / 65536'
);
show(
  'assembly/__rtti_base',
  'Read the byte offset of the runtime type table for this build.',
  'Number(__rtti_base)'
);
example(
  'assembly/fft',
  'Transform two real samples in place, with zero imaginary parts.',
  `const data = Float64Array.of(3, 0, 1, 0);
fft(data, 2, 0);
console.log(data.join(', '));`,
  '4, 0, 2, 0'
);
example(
  'assembly/rfft',
  'Transform a single impulse into four unit Fourier coefficients.',
  `const samples = Float64Array.of(1, 0, 0, 0);
const bins = new Float64Array(2 * samples.length);
rfft(samples, samples.length, bins);
console.log(bins.join(', '));`,
  '1, 0, 1, 0, 1, 0, 1, 0'
);
example(
  'assembly/complex',
  'Measure the magnitude of a complex value using the same WebAssembly instance.',
  `import { complex_abs } from '@danielsimonjr/mathts-wasm';

const z = complex(3, 4);
console.log(complex_abs(z));`,
  '5'
);

const scalarKernels = {
  chebyshevT: ['Evaluate the cubic Chebyshev polynomial at one half.', '(3, 0.5)', '-1'],
  hermiteH: ['Evaluate the second Hermite polynomial at the origin.', '(2, 0)', '-2'],
  laguerreL: ['Evaluate the linear Laguerre polynomial at two.', '(1, 2)', '-1'],
  legendreP: ['Evaluate the second Legendre polynomial at zero.', '(2, 0)', '-0.5'],
  cosIntegral: ['Find the cosine integral at one radian.', '(1).toFixed(5)', '0.33740'],
  sinIntegral: ['Find the sine integral at one radian.', '(1).toFixed(5)', '0.94608'],
  expIntegralEi: ['Evaluate the exponential integral at one.', '(1).toFixed(5)', '1.89512'],
  logIntegral: ['Evaluate the logarithmic integral at two.', '(2).toFixed(5)', '1.04516'],
  erfi: ['Evaluate the imaginary error function at one.', '(1).toFixed(5)', '1.65043'],
  partitions: [
    'Count the ways to write five as a sum of positive integers, ignoring order.',
    '(5)',
    '7',
  ],
  harmonicNumber: [
    'Sum the reciprocals of the first four positive integers.',
    '(4).toFixed(5)',
    '2.08333',
  ],
  divisorSigma: ['Sum the positive divisors of twelve.', '(12, 1)', '28'],
  eulerPhi: ['Count the positive integers up to twelve that are coprime to it.', '(12)', '4'],
  moebiusMu: ['Evaluate the Möbius function on a number with a squared prime factor.', '(12)', '0'],
  discriminant: ['Detect the repeated root of x² − 2x + 1.', '(Float64Array.of(1, -2, 1))', '0'],
  resultant: [
    'Check whether x² − 1 and x − 1 share a root.',
    '(Float64Array.of(-1, 0, 1), Float64Array.of(-1, 1))',
    '0',
  ],
};
for (const [name, [caption, call, output]] of Object.entries(scalarKernels)) {
  show('assembly/' + name, caption, name + call, output);
}

const arrayKernels = {
  rowReduce: [
    'Reduce a two-row augmented matrix to read off x = 2 and y = 1.',
    'Float64Array.of(1, 1, 3, 0, 1, 1), 2, 3, 1e-12',
    '1, 0, 2, 0, 1, 1',
  ],
  characteristicPolynomial: [
    'Find the coefficients for a diagonal matrix with entries two and three.',
    'Float64Array.of(2, 0, 0, 3), 2',
    '6, -5, 1',
  ],
  polyadd: [
    'Add 1 + 2x to 3 + x², with the constant coefficient first.',
    'Float64Array.of(1, 2), Float64Array.of(3, 0, 1)',
    '4, 2, 1',
  ],
  polynomialQuotient: [
    'Divide x² − 1 by x − 1 and read off the coefficients of x + 1.',
    'Float64Array.of(-1, 0, 1), Float64Array.of(-1, 1)',
    '1, 1',
  ],
  polynomialRemainder: [
    'Find the remainder of x² + 1 divided by x − 1.',
    'Float64Array.of(1, 0, 1), Float64Array.of(-1, 1)',
    '2',
  ],
  polynomialGCD: [
    'Find the common factor of x² − 1 and x − 1.',
    'Float64Array.of(-1, 0, 1), Float64Array.of(-1, 1)',
    '-1, 1',
  ],
  polynomialLCM: [
    'Find the least common multiple of x − 1 and x + 1.',
    'Float64Array.of(-1, 1), Float64Array.of(1, 1)',
    '-1, 0, 1',
  ],
  padeApproximant: [
    'Approximate exp(x) with a linear numerator and denominator. Each pair starts with the constant term.',
    'Float64Array.of(1, 1, 0.5), 1, 1',
    '1, 0.5, 1, -0.5',
  ],
  residue: [
    'Read the residue followed by the pole of 2 divided by x − 3.',
    'Float64Array.of(2), Float64Array.of(-3, 1)',
    '2, 3',
  ],
  medfilt: [
    'Remove an isolated spike with a three-point median filter.',
    'Float64Array.of(0, 0, 9, 0, 0), 3',
    '0, 0, 0, 0, 0',
  ],
  windowFunction: ['Generate a three-sample Hann window using window type 2.', '3, 2', '0, 1, 0'],
  divisors: ['List every positive divisor of twelve.', '12', '1, 2, 3, 4, 6, 12'],
  integerDigits: ['Write thirteen in base two.', '13, 2', '1, 1, 0, 1'],
  primeFactors: ['List the prime factors of eighteen with multiplicity.', '18', '2, 3, 3'],
  linprog: [
    'Minimize −x for 0 ≤ x ≤ 4.',
    'Float64Array.of(-1), 1, Float64Array.of(1), Float64Array.of(4), 1',
    '4',
  ],
  quadprog: [
    'Minimize x² − 4x subject to x ≤ 1.',
    'Float64Array.of(2), 1, Float64Array.of(-4), Float64Array.of(1), 1, Float64Array.of(1)',
    '1',
  ],
};
for (const [name, [caption, args, output]] of Object.entries(arrayKernels)) {
  example(
    'assembly/' + name,
    caption,
    `const result = ${name}(${args});\nconsole.log(result.join(', '));`,
    output
  );
}

example(
  'expression/Worksheet',
  'Set a radius and evaluate a formula in the worksheet scope.',
  `const sheet = new Worksheet();
sheet.set('radius', 3);
console.log(sheet.evaluate('radius^2'));`,
  '9'
);
show(
  'expression/RangeVariable',
  'List an inclusive range with a step of two.',
  "new RangeVariable(1, 7, 3, {}).values().join(', ')",
  '1, 3, 5, 7'
);
show(
  'expression/defaultMathScope',
  'Check whether multiplication is defined in the default scope.',
  "Object.hasOwn(defaultMathScope, 'multiply')",
  'true'
);
show(
  'expression/embeddedDocs',
  'Check whether embedded help covers complex numbers.',
  "Object.hasOwn(embeddedDocs, 'complex')",
  'true'
);
show(
  'expression/SCALAR_OPERATORS',
  'Check whether the scalar operator table defines addition.',
  "Object.hasOwn(SCALAR_OPERATORS, '+')",
  'true'
);
show(
  'expression/SCALAR_NARY_OPERATORS',
  'Check whether clamp has a scalar implementation.',
  "Object.hasOwn(SCALAR_NARY_OPERATORS, 'clamp')",
  'true'
);
for (const pkg of ['expression', 'compat']) {
  example(
    pkg + '/Parser',
    'Set a variable before evaluating an expression.',
    `const parser = new Parser();
parser.set('x', 6);
console.log(parser.evaluate('x * 7'));`,
    '42'
  );
  show(
    pkg + '/ConstantNode',
    'Evaluate a numeric literal.',
    'new ConstantNode(42).evaluate()',
    '42'
  );
  show(
    pkg + '/SymbolNode',
    'Resolve a symbol in a supplied scope.',
    "new SymbolNode('height').evaluate({ height: 12 })",
    '12'
  );
  example(
    pkg + '/OperatorNode',
    'Build and evaluate a sum directly as a syntax tree.',
    `import { ConstantNode } from '@danielsimonjr/mathts-${pkg}';

const sum = new OperatorNode('+', 'add', [new ConstantNode(2), new ConstantNode(3)]);
console.log(sum.evaluate());`,
    '5'
  );
  example(
    pkg + '/ArrayNode',
    'Build a two-element array expression.',
    `import { ConstantNode } from '@danielsimonjr/mathts-${pkg}';

const node = new ArrayNode([new ConstantNode(2), new ConstantNode(3)]);
console.log(node.toString());`,
    '[2, 3]'
  );
}

const kernelFits = {
  expfit: [
    'Fit an exponential to a sequence that doubles at each step.',
    '0, 1, 2',
    '1, 2, 4',
    '1.000, 0.693',
  ],
  logfit: [
    'Fit a + b log(x) to samples of 2 + log(x).',
    '1, Math.E, Math.E ** 2',
    '2, 3, 4',
    '1.000, 2.000',
  ],
  powerfit: [
    'Fit a power law to the first three positive squares.',
    '1, 2, 3',
    '1, 4, 9',
    '1.000, 2.000',
  ],
};
for (const [name, [caption, xs, ys, output]] of Object.entries(kernelFits)) {
  example(
    'assembly/' + name,
    caption,
    `const result = ${name}(Float64Array.of(${xs}), Float64Array.of(${ys}));
console.log(Array.from(result, x => x.toFixed(3)).join(', '));`,
    output
  );
}
show(
  'assembly/nullspace',
  'Find a vector perpendicular to the row [1, 1].',
  "nullspace(Float64Array.of(1, 1), 1, 2).join(', ')",
  '-1, 1'
);
show(
  'assembly/resample',
  'Double the sample rate of a constant signal.',
  'resample(Float64Array.of(2, 2, 2, 2), 2, 1).length',
  '8'
);
show(
  'assembly/carmichaelLambda',
  'Find the exponent of the multiplicative group modulo eight.',
  'carmichaelLambda(8)',
  '2'
);
show(
  'assembly/chineseRemainder',
  'Find the smallest nonnegative integer that leaves two modulo three and one modulo five.',
  'chineseRemainder(Float64Array.of(2, 1), Float64Array.of(3, 5))',
  '11'
);
show(
  'assembly/jacobiSymbol',
  'Check the symbol for a perfect square modulo seven.',
  'jacobiSymbol(4, 7)',
  '1'
);

const coreErrors = {
  ArgumentsError: ["'distance', 1, 2", 'ARGUMENTS_COUNT'],
  IndexError: ['8, 0, 3', 'INDEX_OUT_OF_RANGE'],
  DimensionError: ['[2, 3], [2, 4]', 'DIMENSION_MISMATCH'],
  NumericError: ["'The computation overflowed.'", 'NUMERIC_ERROR'],
  DomainError: ["'A real square root requires a nonnegative input.'", 'DOMAIN_ERROR'],
  MathError: ["'The sum did not converge.'", 'MATH_ERROR'],
  ParseError: ["'Expected a closing parenthesis.'", 'PARSE_ERROR'],
  AmbiguousUnitError: ["'ton', ['shortton', 'longton', 't']", 'UNIT_AMBIGUOUS'],
  DimensionMismatchError: ["'Cannot add lengths to times.'", 'UNIT_DIMENSION_MISMATCH'],
  UnitParseError: ["'Expected a unit after the slash.'", 'UNIT_PARSE'],
};
for (const [name, [args, code]] of Object.entries(coreErrors)) {
  example(
    'core/' + name,
    'Read the error code so a caller can handle this condition independently of the message.',
    `const error = new ${name}(${args});
console.log(error.code);`,
    code
  );
}

const coreChecks = {
  ERROR_CODES: [
    'Check for the documented index error code.',
    "ERROR_CODES.includes('INDEX_OUT_OF_RANGE')",
    'true',
  ],
  DEFAULT_CONFIG: [
    'Find the default precision before applying overrides.',
    'DEFAULT_CONFIG.precision',
    '64',
  ],
  FunctionRegistry: [
    'Override the precision in a private registry.',
    'new FunctionRegistry({ precision: 32 }).getConfig().precision',
    '32',
  ],
  math: ['Read the active precision without changing it.', 'math.config().precision'],
  registry: [
    'Read the matrix representation used by the shared registry.',
    'registry.getConfig().matrix',
  ],
  machineEpsilon: [
    'Check whether adding machine epsilon changes the value of one.',
    '1 + machineEpsilon !== 1',
    'true',
  ],
  machinePrecision: [
    'Count the whole decimal digits of machine precision.',
    'Math.floor(machinePrecision)',
    '15',
  ],
  maxExtraPrecision: [
    'Check whether five guard digits fit the configured limit.',
    'maxExtraPrecision >= 5',
    'true',
  ],
  maxMachineNumber: [
    'Check whether doubling the largest finite double overflows.',
    'Number.isFinite(2 * maxMachineNumber)',
    'false',
  ],
  minMachineNumber: [
    'Check whether the smallest normal double is larger than the smallest subnormal.',
    'minMachineNumber > Number.MIN_VALUE',
    'true',
  ],
  maxNumber: [
    'Inspect the upper bound in decimal notation without converting to a double.',
    'maxNumber.toString()',
  ],
  minNumber: [
    'Inspect the lower positive bound without rounding it to zero.',
    'minNumber.toString()',
  ],
  maxPrecision: [
    'Check whether the upper precision bound admits 100 digits.',
    '100 <= maxPrecision',
    'true',
  ],
  minPrecision: [
    'Check the lower precision bound for single-digit calculations.',
    '1 >= minPrecision',
    'true',
  ],
  ROOT_SAFE_MIN: [
    'Check whether squaring this threshold produces a nonzero result.',
    'ROOT_SAFE_MIN ** 2 > 0',
    'true',
  ],
  SQUARES_SAFE_MIN: [
    'Check whether a squared magnitude falls below the threshold.',
    '(1e-130) ** 2 < SQUARES_SAFE_MIN',
    'true',
  ],
  isUnitValue: ['Check whether a plain number carries a unit.', 'isUnitValue(12)', 'false'],
  MATHTS_CONVERSIONS: [
    'Find the registered conversion from a string to a number.',
    "MATHTS_CONVERSIONS.some(c => c.from === 'string' && c.to === 'number')",
    'true',
  ],
  MATHTS_TYPES: [
    'Use the registered bigint predicate on a literal.',
    "MATHTS_TYPES.find(t => t.name === 'bigint')?.test(3n)",
    'true',
  ],
  TypeRegistry: [
    'Check for a custom type before registering it.',
    "new TypeRegistry().hasType('Point')",
    'false',
  ],
  $UnitSystem: ['Read the preferred unit system without changing it.', '$UnitSystem.get()'],
  AMBIGUOUS_UNIT_SPELLINGS: [
    'List the possible interpretations of a ton.',
    "AMBIGUOUS_UNIT_SPELLINGS.ton.readings.join(', ')",
    'shortton, longton, t',
  ],
  BEST_PREFIXES: [
    'Check whether automatic formatting can use the kilo prefix.',
    "BEST_PREFIXES.includes('k')",
    'true',
  ],
  BIGNUMBER_TEN: [
    'Raise ten to the third power with decimal arithmetic.',
    'BIGNUMBER_TEN.pow(3).toString()',
    '1000',
  ],
  BUILTIN_UNIT_SYSTEMS: [
    'Look for the centimetre–gram–second system.',
    "BUILTIN_UNIT_SYSTEMS.includes('cgs')",
    'true',
  ],
  CURRENCY_DIMENSION: [
    'Read the dimension name shared by monetary units.',
    'CURRENCY_DIMENSION.name',
    'MoneyUnit',
  ],
  DIMENSIONLESS: [
    'Verify that all dimension exponents are zero.',
    'Object.values(DIMENSIONLESS).every(n => n === 0)',
    'true',
  ],
  LN2_EXACT_SCALE: ['Read the symbolic exponent of ln(2).', 'LN2_EXACT_SCALE.irrationals.ln2', '1'],
  MAX_UNIT_STRING_LENGTH: [
    'Check the length limit before parsing a compound unit.',
    "'kg m / s^2'.length <= MAX_UNIT_STRING_LENGTH",
    'true',
  ],
  NAMED_IRRATIONALS: [
    'Read the first ten decimal digits of π without rounding.',
    'NAMED_IRRATIONALS.pi.slice(0, 12)',
    '3.1415926535',
  ],
  NAMED_SCALES: [
    'Find the exact decimal scale of an inch in metres.',
    'NAMED_SCALES.inch',
    '0.0254',
  ],
  PI_EXACT_SCALE: ['Read the symbolic exponent of π.', 'PI_EXACT_SCALE.irrationals.pi', '1'],
  REFUSED_UNIT_SPELLINGS: [
    'Check whether Mach is rejected as a fixed unit.',
    "Object.hasOwn(REFUSED_UNIT_SPELLINGS, 'Mach')",
    'true',
  ],
  SI_DIMENSION_LENGTH: [
    'Allocate a zero exponent for each SI base dimension.',
    "new Int8Array(SI_DIMENSION_LENGTH).join(', ')",
    '0, 0, 0, 0, 0, 0, 0',
  ],
  UNIT_DIMENSION_LENGTH: [
    'Allocate an exponent vector including additional dimensions.',
    'new Int8Array(UNIT_DIMENSION_LENGTH).length',
    '10',
  ],
  UNIT_EXACT_SCALE: [
    'Check whether the rational numerator and denominator cancel.',
    'UNIT_EXACT_SCALE.num === UNIT_EXACT_SCALE.den',
    'true',
  ],
  UNIT_PREFIX_SETS: [
    'Read the exponent for the short kilo prefix.',
    'UNIT_PREFIX_SETS.SHORT.k.power',
    '3',
  ],
  UNIT_ROW_ALIASES: [
    'Resolve a plural spelling to its canonical unit row.',
    'UNIT_ROW_ALIASES.meters',
    'meter',
  ],
  UNIT_ROWS: ['Find the base dimension assigned to a metre.', 'UNIT_ROWS.meter.base', 'LENGTH'],
};
for (const [name, [caption, expression, output]] of Object.entries(coreChecks)) {
  show('core/' + name, caption, expression, output);
}

const parserChecks = {
  properties: [
    'Check whether operator precedence covers conditional expressions.',
    "properties.some(row => Object.hasOwn(row, 'ConditionalNode'))",
    'true',
  ],
  keywords: ['Check whether end has special meaning in an index.', "keywords.has('end')", 'true'],
  EXPRESSION_SCOPE_OMIT: [
    'Check whether evaluate is excluded from the default expression scope.',
    "EXPRESSION_SCOPE_OMIT.has('evaluate')",
    'true',
  ],
  SCALAR_BINARY_OPERATOR_NAMES: [
    'Look up multiplication by symbol.',
    "SCALAR_BINARY_OPERATOR_NAMES.includes('*')",
    'true',
  ],
  SCALAR_BINARY_OPERATORS: [
    'Evaluate multiplication directly through its operator definition.',
    "SCALAR_BINARY_OPERATORS['*'].evaluate(3, 4)",
    '12',
  ],
  SCALAR_FUNCTION_LOWERING: [
    'Find the scalar operation used for a natural logarithm.',
    'SCALAR_FUNCTION_LOWERING.ln',
    'log',
  ],
  SCALAR_FUNCTIONS: [
    'Check whether exp can be compiled as a scalar function.',
    "SCALAR_FUNCTIONS.includes('exp')",
    'true',
  ],
  SCALAR_NARY_OPERATOR_NAMES: [
    'Check for a three-argument clamp operation.',
    "SCALAR_NARY_OPERATOR_NAMES.includes('clamp')",
    'true',
  ],
  SCALAR_UNARY_OPERATOR_NAMES: [
    'Look up the logarithm by its operator name.',
    "SCALAR_UNARY_OPERATOR_NAMES.includes('log')",
    'true',
  ],
  SCALAR_UNARY_OPERATORS: [
    'Evaluate the exponential at zero through its registered definition.',
    'SCALAR_UNARY_OPERATORS.exp.evaluate(0)',
    '1',
  ],
  ScalarBuildError: [
    'Read an error message from a failed expression build.',
    "new ScalarBuildError('Expected a scalar.').message",
    'Expected a scalar.',
  ],
  DEFAULT_SYSTEM_VARIABLES: [
    'Read the first index used by an unmodified worksheet.',
    'DEFAULT_SYSTEM_VARIABLES.ORIGIN',
    '1',
  ],
  WorksheetError: [
    'Retain the original evaluator error for inspection.',
    "new WorksheetError('Cell failed.', [], new Error('Unknown name')).cause instanceof Error",
    'true',
  ],
};
for (const [name, [caption, expression, output]] of Object.entries(parserChecks)) {
  show('expression/' + name, caption, expression, output);
}

const trees = {
  AccessorNode: [
    'Write an indexed expression for the first item of a vector.',
    'SymbolNode, IndexNode, ConstantNode',
    "new AccessorNode(new SymbolNode('v'), new IndexNode([new ConstantNode(1)]))",
    'v[1]',
  ],
  AssignmentNode: [
    'Represent an assignment as syntax without changing the evaluation scope.',
    'SymbolNode, ConstantNode',
    "new AssignmentNode(new SymbolNode('x'), new ConstantNode(3))",
    'x = 3',
  ],
  BlockNode: [
    'Represent two consecutive expressions in a block.',
    'ConstantNode',
    'new BlockNode([1, 2].map(n => ({ node: new ConstantNode(n) })))',
    '1\n2',
  ],
  ConditionalNode: [
    'Build a conditional expression for a numeric flag.',
    'SymbolNode, ConstantNode',
    "new ConditionalNode(new SymbolNode('ready'), new ConstantNode(1), new ConstantNode(0))",
    'ready ? 1 : 0',
  ],
  FunctionAssignmentNode: [
    'Construct the identity function as an expression.',
    'SymbolNode',
    "new FunctionAssignmentNode('identity', ['x'], new SymbolNode('x'))",
    'identity(x) = x',
  ],
  FunctionNode: [
    'Construct a sine call with a symbolic argument.',
    'SymbolNode',
    "new FunctionNode('sin', [new SymbolNode('x')])",
    'sin(x)',
  ],
  IndexNode: [
    'Write a row and column index.',
    'ConstantNode',
    'new IndexNode([new ConstantNode(2), new ConstantNode(3)])',
    '[2, 3]',
  ],
  ObjectNode: [
    'Represent a named coordinate as an object expression.',
    'ConstantNode',
    'new ObjectNode({ x: new ConstantNode(3) })',
    '{"x": 3}',
  ],
  ParenthesisNode: [
    'Preserve explicit grouping around a variable.',
    'SymbolNode',
    "new ParenthesisNode(new SymbolNode('x'))",
    '(x)',
  ],
  RangeNode: [
    'Represent the integers from one through five.',
    'ConstantNode',
    'new RangeNode(new ConstantNode(1), new ConstantNode(5))',
    '1:5',
  ],
  RelationalNode: [
    'Build a chained comparison with a shared middle operand.',
    'SymbolNode, ConstantNode',
    "new RelationalNode(['smaller', 'smaller'], [new ConstantNode(0), new SymbolNode('x'), new ConstantNode(1)])",
    '0 < x < 1',
  ],
};
for (const pkg of ['expression', 'compat']) {
  for (const [name, [caption, imports, construction, output]] of Object.entries(trees)) {
    example(
      pkg + '/' + name,
      caption,
      `import { ${imports} } from '@danielsimonjr/mathts-${pkg}';

const node = ${construction};
console.log(node.toString());`,
      output
    );
  }
  show(
    pkg + '/ResultSet',
    'Read the visible results of a block in order.',
    "new ResultSet([2, 4]).entries.join(', ')",
    '2, 4'
  );
  example(
    pkg + '/Node',
    'Check whether a literal is a node in an expression tree.',
    `import { ConstantNode } from '@danielsimonjr/mathts-${pkg}';

console.log(new ConstantNode(5) instanceof Node);`,
    'true'
  );
}

const quantities = {
  atomicMass: '1.6605390666e-27 kg',
  avogadro: '6.02214076e+23 mol^-1',
  bohrMagneton: '9.2740100783e-24 m^2 A',
  bohrRadius: '5.29177210903e-11 m',
  boltzmann: '1.380649e-23 (kg m^2) / (s^2 K)',
  classicalElectronRadius: '2.8179403262e-15 m',
  conductanceQuantum: '7.748091729863649e-5 (s^3 A^2) / (kg m^2)',
  coulomb: '8.987551792261171e+9 (kg m^3) / (s^4 A^2)',
  coulombConstant: '8.987551792261171e+9 (kg m^3) / (s^4 A^2)',
  deuteronMass: '3.3435830926e-27 kg',
  electricConstant: '8.8541878128e-12 (s^4 A^2) / (kg m^3)',
  electronMass: '9.1093837015e-31 kg',
  elementaryCharge: '1.602176634e-19 s A',
  faraday: '96485.33212331001 (s A) / mol',
  fermiCoupling: '4.5437956626121594e+14 s^4 / (kg^2 m^4)',
  firstRadiation: '3.7417718521927573e-16 (kg m^4) / s^3',
  gasConstant: '8.31446261815324 (kg m^2) / (s^2 K mol)',
  gravitationConstant: '6.6743e-11 m^3 / (kg s^2)',
  gravity: '9.80665 m / s^2',
  hartreeEnergy: '4.3597447222071e-18 (kg m^2) / s^2',
  inverseConductanceQuantum: '12906.403729652257 (kg m^2) / (s^3 A^2)',
  klitzing: '25812.807459304513 (kg m^2) / (s^3 A^2)',
  loschmidt: '2.686780111798444e+25 m^-3',
  magneticConstant: '1.25663706212e-6 (kg m) / (s^2 A^2)',
  magneticFluxQuantum: '2.0678338484619295e-15 (kg m^2) / (s^2 A)',
  molarMass: '9.9999999965e-4 kg / mol',
  molarMassC12: '0.0119999999958 kg / mol',
  molarPlanckConstant: '3.990312712893431e-10 (kg m^2) / (s mol)',
  molarVolume: '0.022413969545014137 m^3 / mol',
  neutronMass: '1.6749271613e-27 kg',
  nuclearMagneton: '5.0507837461e-27 m^2 A',
  planckCharge: '1.87554603778e-18 s A',
  planckConstant: '6.62607015e-34 (kg m^2) / s',
  planckLength: '1.616255e-35 m',
  planckMass: '2.176435e-8 kg',
  planckTemperature: '1.416785e+32 K',
  planckTime: '5.391245e-44 s',
  protonMass: '1.67262192369e-27 kg',
  quantumOfCirculation: '3.6369475516e-4 m^2 / s',
  reducedPlanckConstant: '1.0545718176461565e-34 (kg m^2) / s',
  rydberg: '1.097373156816e+7 m^-1',
  secondRadiation: '0.014387768775039337 m K',
  speedOfLight: '2.99792458e+8 m / s',
  stefanBoltzmann: '5.67037441918443e-8 kg / (s^3 K^4)',
  thomsonCrossSection: '6.6524587321e-29 m^2',
  vacuumImpedance: '376.730313667 (kg m^2) / (s^3 A^2)',
  wienDisplacement: '0.002897771955 m K',
};
for (const [name, output] of Object.entries(quantities)) {
  show(
    'compat/' + name,
    'Express this quantity using SI base units.',
    name + '.toSI().toString()',
    output
  );
}

const compatCalls = {
  _false: ['Test the false literal in a conditional.', "_false ? 'on' : 'off'", 'off'],
  _null: ['Choose a fallback for the null literal.', "_null ?? 'missing'", 'missing'],
  _true: ['Test the true literal in a conditional.', "_true ? 'on' : 'off'", 'on'],
  add: ['Add two vectors element by element.', 'JSON.stringify(add([1, 2], [3, 4]))', '[4,6]'],
  addScalar: ['Add two scalar values.', 'addScalar(2, 5)', '7'],
  and: [
    'Check whether a measurement lies strictly between zero and one.',
    'and(0.7 > 0, 0.7 < 1)',
    'true',
  ],
  apply: [
    'Sum each row independently.',
    'JSON.stringify(apply([[1, 2], [3, 4]], 1, sum))',
    '[3,7]',
    'sum',
  ],
  atan2: [
    'Find the polar angle of a point on the positive vertical axis.',
    'atan2(1, 0)',
    '1.5707963267948966',
  ],
  chain: [
    'Add three to two before multiplying the sum by four.',
    'chain(2).add(3).multiply(4).done()',
    '20',
  ],
  compile: [
    'Evaluate a compiled expression at x = 3.',
    "compile('x^2 + 1').evaluate({ x: 3 })",
    '10',
  ],
  compileExpr: [
    'Substitute the base and height in a compiled triangle area formula.',
    "compileExpr('b * h / 2').evaluate({ b: 4, h: 3 })",
    '6',
  ],
  config: ['Inspect the active number representation.', 'config().number'],
  conj: [
    'Reflect a complex number across the real axis.',
    'conj(complex(2, 3)).toString()',
    '2 - 3i',
    'complex',
  ],
  den: [
    'Read the denominator after reduction.',
    'den(fraction(8, 12)).toString()',
    '3',
    'fraction',
  ],
  diag: [
    'Extract the main diagonal of a square array.',
    'JSON.stringify(diag([[1, 2], [3, 4]]))',
    '[1,4]',
  ],
  diff: [
    'Find the changes between successive readings.',
    'JSON.stringify(diff([1, 4, 9, 16]))',
    '[3,5,7]',
  ],
  divide: ['Divide three into eight equal parts.', 'divide(3, 8)', '0.375'],
  divideScalar: ['Divide six by three as scalars.', 'divideScalar(6, 3)', '2'],
  docs: [
    'Look up the embedded complex number documentation.',
    "Object.hasOwn(docs, 'complex')",
    'true',
  ],
  dotDivide: [
    'Find ratios at corresponding array positions.',
    'JSON.stringify(dotDivide([6, 12], [2, 3]))',
    '[3,4]',
  ],
  dotMultiply: [
    'Multiply corresponding array entries.',
    'JSON.stringify(dotMultiply([2, 3], [4, 5]))',
    '[8,15]',
  ],
  dotPow: ['Square each vector entry.', 'JSON.stringify(dotPow([2, 3], 2))', '[4,9]'],
  equal: [
    'Compare a computed sum with the expected decimal value.',
    'equal(0.1 + 0.2, 0.3)',
    'true',
  ],
  equalScalar: ['Compare scalar numbers.', 'equalScalar(4, 2 ** 2)', 'true'],
  evaluateWithOptions: [
    'Evaluate a formula with a supplied scope in safe mode.',
    "evaluateWithOptions('2 * x', { x: 5 }, { safe: true })",
    '10',
  ],
  filter: [
    'Keep only positive readings.',
    'JSON.stringify(filter([-2, 1, 0, 4], n => n > 0))',
    '[1,4]',
  ],
  i: ['Check the real part of the square of the imaginary unit.', 'i.mul(i).re', '-1'],
  ImmutableDenseMatrix: [
    'Inspect the dimensions of a read-only matrix.',
    'JSON.stringify(new ImmutableDenseMatrix([[1, 2, 3]]).size())',
    '[1,3]',
  ],
  Infinity_: [
    'Test whether the exported infinity is finite.',
    'Number.isFinite(Infinity_)',
    'false',
  ],
  isBigNumber_: [
    'Recognize a high-precision decimal.',
    "isBigNumber_(bignumber('1.234'))",
    'true',
    'bignumber',
  ],
  isCollection: ['Check whether an array counts as a collection.', 'isCollection([3, 4])', 'true'],
  isComplex_: [
    'Recognize a complex number with nonzero imaginary part.',
    'isComplex_(complex(2, 3))',
    'true',
    'complex',
  ],
  isDenseMatrix: [
    'Check the storage type of a dense matrix.',
    "isDenseMatrix(matrix([[1, 2]], 'dense'))",
    'true',
    'matrix',
  ],
  isFraction_: [
    'Recognize an exact rational value.',
    'isFraction_(fraction(2, 3))',
    'true',
    'fraction',
  ],
  isMatrix: [
    'Test a matrix built from nested arrays.',
    'isMatrix(matrix([[2, 1]]))',
    'true',
    'matrix',
  ],
  isNumber_: ['Distinguish a numeric string from a native number.', "isNumber_('2')", 'false'],
  isSparseMatrix: [
    'Check whether a diagonal matrix uses sparse storage.',
    'isSparseMatrix(sparse([[1, 0], [0, 2]]))',
    'true',
    'sparse',
  ],
  isUnit: ['Recognize a length with units.', "isUnit(unit(2, 'cm'))", 'true', 'unit'],
  larger: [
    'Compare the absolute sizes of two measurements.',
    'larger(Math.abs(-4), Math.abs(3))',
    'true',
  ],
  largerEq: ['Check that a measurement at the lower bound is accepted.', 'largerEq(3, 3)', 'true'],
  leftShift: ['Move the bits of three left by two places.', 'leftShift(3, 2)', '12'],
  map: ['Square each entry of a vector.', 'JSON.stringify(map([1, 2, 3], n => n * n))', '[1,4,9]'],
  mapSlices: [
    'Select the maximum value along each row.',
    'JSON.stringify(mapSlices([[1, 2], [3, 4]], 1, max))',
    '[2,4]',
    'max',
  ],
  matrixFromFunction: [
    'Build a two-by-two identity matrix from its indices.',
    'JSON.stringify(matrixFromFunction([2, 2], ([r, c]) => Number(r === c)))',
    '[[1,0],[0,1]]',
  ],
  mod: ['Wrap a clock reading back into the 24-hour range.', 'mod(27, 24)', '3'],
  multiply: [
    'Multiply a row by a column to obtain their dot product.',
    'JSON.stringify(multiply([[2, 3]], [[4], [5]]))',
    '[[23]]',
  ],
  multiplyScalar: [
    'Compute a rectangle area from two scalar lengths.',
    'multiplyScalar(3, 4)',
    '12',
  ],
  NaN_: [
    'Recognize a value representing an undefined numeric result.',
    'Number.isNaN(NaN_)',
    'true',
  ],
  not: ['Negate a failed comparison.', 'not(2 > 3)', 'true'],
  nullish: ['Keep an explicit zero when applying a fallback.', 'nullish(0, 42)', '0'],
  num: ['Read the numerator after reduction.', 'num(fraction(8, 12)).toString()', '2', 'fraction'],
  or: ['Check whether at least one input is positive.', 'or(-2 > 0, 3 > 0)', 'true'],
  parse: ['Inspect the top-level node of a parsed product.', "parse('2 * x').type", 'OperatorNode'],
  parser: ['Evaluate a power with a fresh parser.', "parser().evaluate('2 ^ 5')", '32'],
  parserWithOptions: [
    'Evaluate a product with a parser in safe mode.',
    "parserWithOptions({ safe: true }).evaluate('3 * 7')",
    '21',
  ],
  pi: ['Find the area of a circle with radius five.', '(pi * 5 ** 2).toFixed(3)', '78.540'],
  polynomialRoot: [
    'Solve 2x − 6 = 0, passing the constant coefficient first.',
    'JSON.stringify(polynomialRoot(-6, 2))',
    '[3]',
  ],
  reviver: [
    'Restore the imaginary part of a serialized complex value.',
    `JSON.parse('{"mathjs":"Complex","re":2,"im":3}', reviver).im`,
    '3',
  ],
  rightArithShift: [
    'Shift a negative integer right while preserving its sign.',
    'rightArithShift(-8, 1)',
    '-4',
  ],
  rightLogShift: [
    'Shift a negative integer right with zero fill.',
    'rightLogShift(-8, 1)',
    '2147483644',
  ],
  shims: [
    'Check whether a compatibility adapter exists for fractions.',
    "Object.hasOwn(shims, 'fraction')",
    'true',
  ],
  smaller: ['Check a strict upper bound.', 'smaller(4, 5)', 'true'],
  smallerEq: ['Include the endpoint in an upper bound.', 'smallerEq(5, 5)', 'true'],
  splitUnit: [
    'Separate a duration into hours and minutes.',
    "String(splitUnit(unit(90, 'min'), ['h', 'min']))",
    '1 h,30 min',
    'unit',
  ],
  squeeze: [
    'Remove singleton axes around a vector.',
    'JSON.stringify(squeeze([[[1], [2], [3]]]))',
    '[1,2,3]',
  ],
  subtract: [
    'Calculate a displacement from two coordinate pairs.',
    'JSON.stringify(subtract([5, 7], [2, 3]))',
    '[3,4]',
  ],
  subtractScalar: ['Find the signed change in a scalar reading.', 'subtractScalar(3, 5)', '-2'],
  tau: ['Express a quarter turn in radians.', '(tau / 4).toFixed(4)', '1.5708'],
  unaryMinus: ['Reverse the sign of a negative number.', 'unaryMinus(-3)', '3'],
  unaryPlus: ['Preserve the sign of a negative number.', 'unaryPlus(-3)', '-3'],
  unequal: ['Check whether two lengths differ.', 'unequal(3, 5)', 'true'],
  Unit: ['Convert metres to centimetres.', "new Unit(2, 'm').toNumeric('cm')", '200'],
  xor: ['Check whether exactly one condition holds.', 'xor(2 > 1, 4 < 3)', 'true'],
  Fraction: ['Reduce six eighths to lowest terms.', 'new Fraction(6, 8).toFraction()', '3/4'],
  isCompatFractionValue: [
    'Recognize the fraction representation used by the compatibility API.',
    'isCompatFractionValue(fraction(2, 3))',
    'true',
    'fraction',
  ],
  all: [
    'Check whether the complete factory collection includes addition.',
    "Object.hasOwn(all, 'createAdd')",
    'true',
  ],
  arg: [
    'Read the phase of a positive imaginary number in radians.',
    'arg(complex(0, 1))',
    '1.5707963267948966',
    'complex',
  ],
  BigNumber: [
    'Preserve an integer above the exact range of a JavaScript number.',
    "new BigNumber('9007199254740993').toString()",
    '9007199254740993',
  ],
  compatVersion: ['Read the installed compatibility package release.', 'compatVersion'],
  Complex: ['Find the magnitude of 3 + 4i.', 'new Complex(3, 4).abs()', '5'],
  index: ['Select the second entry of a vector.', 'subset([10, 20, 30], index(1))', '20', 'subset'],
  Index: [
    'Check that two scalar coordinates select just one entry.',
    'new Index(1, 2).isScalar()',
    'true',
  ],
  toBest: [
    'Format a long distance with a suitable unit prefix.',
    "toBest(unit(3000, 'm')).toString()",
    '3 km',
    'unit',
  ],
  version: ['Read the version of the supported math.js API.', 'version'],
  ctranspose: [
    'Conjugate and transpose a one-element matrix.',
    'String(ctranspose([[complex(2, 3)]]))',
    '2 - 3i',
    'complex',
  ],
  det: ['Compute the signed area multiplier of a linear map.', 'det([[1, 2], [3, 4]])', '-2'],
  lsolve: [
    'Solve a lower triangular system by forward substitution.',
    'JSON.stringify(lsolve([[2, 0], [1, 3]], [4, 5]))',
    '[[2],[1]]',
  ],
  lsolveAll: [
    'List solutions of a lower triangular system.',
    'JSON.stringify(lsolveAll([[2, 0], [1, 3]], [4, 5]))',
    '[[[2],[1]]]',
  ],
  lusolve: [
    'Solve a two-equation system using LU factors.',
    'JSON.stringify(lusolve([[2, 1], [1, 1]], [5, 3]))',
    '[[2],[1]]',
  ],

  rotationMatrix: [
    'Create a two-dimensional rotation through zero radians.',
    'rotationMatrix(0).toString()',
    '[[1, 0], [0, 1]]',
  ],
  trace: ['Add the diagonal entries of a matrix.', 'trace([[1, 2], [3, 4]])', '5'],
  transpose: [
    'Turn a row vector into a column.',
    'JSON.stringify(transpose([[1, 2, 3]]))',
    '[[1],[2],[3]]',
  ],
  usolve: [
    'Solve an upper triangular system by back substitution.',
    'JSON.stringify(usolve([[2, 1], [0, 3]], [5, 3]))',
    '[[2],[1]]',
  ],
  usolveAll: [
    'List solutions of an upper triangular system.',
    'JSON.stringify(usolveAll([[2, 1], [0, 3]], [5, 3]))',
    '[[[2],[1]]]',
  ],
  flatten: [
    'Read a rectangular array in row order.',
    'JSON.stringify(flatten([[1, 2], [3, 4]]))',
    '[1,2,3,4]',
  ],
  replacer: [
    'Serialize the real and imaginary parts for a later round trip.',
    'JSON.stringify(complex(2, 3), replacer)',
    '{"mathjs":"Complex","re":2,"im":3}',
    'complex',
  ],
  efimovFactor: [
    'Estimate the ratio after two successive Efimov scaling steps.',
    '(efimovFactor ** 2).toFixed(2)',
    '515.29',
  ],
  fineStructure: [
    'Approximate the reciprocal fine-structure constant.',
    '(1 / fineStructure).toFixed(3)',
    '137.036',
  ],
  sackurTetrode: [
    'Round the dimensionless Sackur–Tetrode constant.',
    'sackurTetrode.toFixed(6)',
    '-1.164871',
  ],
  to: ['Express two kilometres in metres.', "String(to(unit(2, 'km'), 'm'))", '2000 m', 'unit'],
  weakMixingAngle: [
    'Round the weak mixing parameter to three decimal places.',
    'weakMixingAngle.toFixed(3)',
    '0.223',
  ],
};
for (const [name, [caption, expression, output, dependency]] of Object.entries(compatCalls)) {
  const setup = dependency
    ? `import { ${dependency} } from '@danielsimonjr/mathts-compat';\n\n`
    : '';
  example('compat/' + name, caption, setup + `console.log(${expression});`, output);
}
example(
  'compat/forEach',
  'Accumulate the total of a vector.',
  `let total = 0;
forEach([2, 3, 5], value => { total += value; });
console.log(total);`,
  '10'
);
example(
  'compat/typed',
  'Define a numeric overload and call it with a matching argument.',
  `const twice = typed('twice', { number: x => x * 2 });
console.log(twice(3));`,
  '6'
);

example(
  'compat/rotate',
  'Rotate a unit vector through a quarter turn and round off floating-point noise.',
  `const point = rotate([1, 0], Math.PI / 2);
if (Array.isArray(point)) console.log(point.map(Math.round).join(', '));`,
  '0, 1'
);
