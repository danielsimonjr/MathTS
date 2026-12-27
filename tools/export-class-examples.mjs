/** Short, independent examples for the standalone references. Each uses the page import. */
import { numericExamples } from './export-numeric-examples.mjs';
import { valueExamples } from './export-value-examples.mjs';

export const classExamples = { ...numericExamples, ...valueExamples };
function show(symbol, caption, expression, output) {
  const key = symbol.includes('/') ? symbol : 'functions/' + symbol;
  classExamples[key] = {
    caption,
    input: 'console.log(' + expression + ');',
    output: String(output),
  };
}

// Show the difference between a numeric test and a symbolic domain query.
for (const [key, value] of Object.entries({
  'cas/Integers': '7',
  'cas/GaussianIntegers': "'2 + 3*i'",
  'cas/Algebraics': "'sqrt(2)'",
  'cas/Reals': "'sqrt(2)'",
  'cas/Complexes': "'2 + i'",
  Rationals: '5n',
  Booleans: 'true',
  PositiveIntegers: '2',
  NegativeIntegers: '-2',
  PositiveReals: '1.5',
  NegativeReals: '-1.5',
  PositiveRationals: '0.5',
  NegativeRationals: '-0.5',
  NonPositiveIntegers: '0',
  NonNegativeIntegers: '0',
  NonPositiveReals: '0',
  NonNegativeReals: '0',
  NonPositiveRationals: '0',
  NonNegativeRationals: '0',
})) {
  const name = key.split('/').pop();
  show(
    key,
    'Test whether the value belongs to this domain.',
    name + '.contains(' + value + ')',
    true
  );
}
show(
  'cas/SymExpr',
  'Differentiate a polynomial with respect to x.',
  "new SymExpr('x^2').diff('x').toString()",
  '2 * x'
);
show(
  'cas/SymFunction',
  'Substitute an argument into a symbolic function.',
  "new SymFunction('f', ['x'], 'x^2').call(3).toString()",
  9
);
show(
  'cas/SymbolicMatrix',
  'Take the trace of a diagonal matrix.',
  "new SymbolicMatrix([['x', 0], [0, 2]]).trace().toString()",
  'x + 2'
);
show(
  'cas/SeriesData',
  'Read the quadratic coefficient of a series about zero.',
  "new SeriesData('x', 0, [1, 1, '1/2'], 0, 3).coefficient(2)",
  '1/2'
);
show(
  'cas/fold',
  'Nest a binary symbolic function from the left.',
  "fold('f', ['x', 'y', 'z'])",
  'f(f(x, y), z)'
);
for (const key of ['cas/symtrue', 'cas/symfalse']) {
  const name = key.slice(4);
  show(
    key,
    'Read the expression text of a symbolic truth value.',
    name + '.toString()',
    name.slice(3)
  );
}
for (const [key, args, expected] of [
  ['cas/cat', '0, [[1, 2]], [[3, 4]]', '[[1,2],[3,4]]'],
  ['cas/horzcat', '[[1], [2]], [[3], [4]]', '[[1,3],[2,4]]'],
  ['arrayCat', '0, [[1, 2]], [[3, 4]]', '[[1,2],[3,4]]'],
  ['arrayHorzcat', '[[1], [2]], [[3], [4]]', '[[1,3],[2,4]]'],
]) {
  const name = key.split('/').pop();
  show(
    key,
    name.toLowerCase().endsWith('horzcat')
      ? 'Join two columns side by side.'
      : 'Stack two rows along the first axis.',
    'JSON.stringify(' + name + '(' + args + '))',
    expected
  );
}

for (const [name, caption, args, output] of [
  ['append', 'Append two elements to a vector.', '[1, 2], [3, 4]', '[1,2,3,4]'],
  ['argsort', 'Get the original positions in ascending order.', '[40, 10, 20]', '[1,2,0]'],
  ['deleteElements', 'Remove one occurrence of 2.', '[1, 2, 2, 3], new Map([[2, 1]])', '[1,2,3]'],
  ['eye', 'Place ones on the first superdiagonal.', '2, 3, 1', '[[0,1,0],[0,0,1]]'],
  [
    'gather',
    'Group equal values, including nonadjacent occurrences.',
    '[1, 2, 1, 2]',
    '[[1,1],[2,2]]',
  ],
  ['gradient', 'Estimate the derivative at equally spaced samples.', '[0, 1, 4, 9]', '[1,2,4,5]'],
  ['insert', 'Insert 2 before the element at index 1.', '[1, 3], 1, 2', '[1,2,3]'],
  [
    'partition',
    'Make overlapping pairs using a stride of one.',
    '[1, 2, 3], 2, 1',
    '[[1,2],[2,3]]',
  ],
  ['split', 'Split a list into runs of equal values.', '[1, 1, 2, 1]', '[[1,1],[2],[1]]'],
])
  show(name, caption, 'JSON.stringify(' + name + '(' + args + '))', output);
show('last', 'Read the final entry of a list.', 'last([2, 3, 5])', 5);
show('length', 'Count the entries along the outer dimension.', 'length([[1, 2], [3, 4]])', 2);
show(
  'listFold',
  'Multiply the entries starting from the identity.',
  'listFold((a, b) => a * b, 1, [2, 3, 4])',
  24
);
show(
  'searchsorted',
  'Locate the first valid insertion position for a repeated value.',
  'searchsorted([1, 3, 3, 5], 3)',
  1
);
show(
  'log_softmax',
  'Recover the probability assigned to one of two equally likely choices.',
  'Math.exp(log_softmax([0, 0])[0])',
  0.5
);
classExamples['functions/argpartition'] = {
  caption: 'Find the input position of the second smallest value.',
  input:
    'const indices = argpartition([40, 10, 20], 1);\nif (Array.isArray(indices)) console.log(indices[1]);',
  output: '2',
};

for (const name of [
  'Akima1DInterpolator',
  'BarycentricInterpolator',
  'CubicSpline',
  'FloaterHormannInterpolator',
  'InterpolatedUnivariateSpline',
  'KroghInterpolator',
  'PchipInterpolator',
  'UnivariateSpline',
  'AAA',
  'LoessModel',
]) {
  show(
    name,
    'Interpolate a line halfway between two sample points.',
    'Number(new ' +
      name +
      '([0, 1, 2, 3, 4, 5, 6, 7], [1, 3, 5, 7, 9, 11, 13, 15]).evaluate(1.5)).toFixed(2)',
    '4.00'
  );
}
for (const [name, args] of Object.entries({
  PPoly: '[[2], [1]], [0, 1]',
  BPoly: '[[1], [3]], [0, 1]',
  BSpline: '[0, 0, 1, 1], [1, 3], 1',
}))
  show(
    name,
    'Evaluate the line from 1 to 3 at the midpoint.',
    'new ' + name + '(' + args + ').evaluate(0.5)',
    2
  );
for (const [name, out] of Object.entries({
  Polynomial: 2,
  Chebyshev: 2,
  Hermite: 4,
  HermiteE: 2,
  Legendre: 2,
  Laguerre: -1,
})) {
  show(
    name,
    'Evaluate the first-degree basis polynomial at 2.',
    'new ' + name + '([0, 1]).eval(2)',
    out
  );
}
show('Poly1d', 'Evaluate the polynomial x² − 1 at 3.', 'new Poly1d([1, 0, -1]).eval(3)', 8);
show('Interval', 'Measure the distance between the endpoints.', 'new Interval(-2, 3).width()', 5);
show(
  'CenteredInterval',
  'Read the lower endpoint to two decimal places.',
  'new CenteredInterval(5, 2).toInterval().lo.toFixed(2)',
  '3.00'
);
show(
  'Parser',
  'Evaluate an expression in a fresh parser.',
  "new Parser().evaluate('2 + 3 * 4')",
  14
);
classExamples['functions/chain'] = {
  caption: 'Start a chain from 2 and add 3.',
  input: `const value = chain(2);
if (value && typeof value === 'object' && 'add' in value && typeof value.add === 'function') {
  console.log(String(value.add(3)));
}`,
  output: '5',
};
show('Chain', 'Read the value held by a new chain.', 'new Chain(7).done()', 7);
show(
  'MatrixIndex',
  'Check whether the index selects a single entry.',
  'new MatrixIndex(1, 2).isScalar()',
  true
);
show(
  'ImmutableDenseMatrix',
  'Check whether a matrix uses immutable storage.',
  'new ImmutableDenseMatrix([[2, 3]]).isImmutableDenseMatrix',
  true
);
show(
  'Graph',
  'Count nodes in an edgeless graph.',
  'new Graph([{ id: 0 }, { id: 1 }]).numNodes()',
  2
);
show('Digraph', 'Check whether edges have a direction.', 'new Digraph().isDirected()', true);
show(
  'Bounds',
  'Pair each lower bound with the corresponding upper bound.',
  'JSON.stringify(new Bounds([0, 1], [2, 3]).toPairs(2))',
  '[[0,2],[1,3]]'
);
show(
  'CustomStartPointSet',
  'Count the initial positions for a search.',
  'new CustomStartPointSet([[0, 0], [1, 1]]).list().length',
  2
);
show(
  'NonlinearConstraint',
  'Evaluate the squared length before applying a unit upper bound.',
  'new NonlinearConstraint(x => x[0] ** 2, 0, 1).values([0.5])[0]',
  0.25
);
show(
  'TransferFunctionModel',
  'Find the steady-state gain of 2 / (s + 1).',
  'new TransferFunctionModel([2], [1, 1]).dcgain()',
  2
);
show(
  'StateSpaceModel',
  'Check whether a first-order model uses continuous time.',
  'new StateSpaceModel([[-1]], [[1]], [[2]], [[0]]).isContinuous',
  true
);
show(
  'ZerosPolesGainModel',
  'Find the steady-state gain with one pole at −2.',
  'new ZerosPolesGainModel([], [-2], 6).dcgain()',
  3
);
show('GL4_A', 'Count the stages of the Gauss–Legendre method.', 'GL4_A.length', 2);
show('GL4_B', 'Verify that the quadrature weights sum to one.', 'GL4_B[0] + GL4_B[1]', 1);
show(
  'GL4_C',
  'Verify that the two nodes are symmetric around the midpoint.',
  'GL4_C[0] + GL4_C[1]',
  1
);
for (const [name, op] of Object.entries({
  GPU_ELEMENTWISE_OPS: 'abs',
  GPU_REDUCE_OPS: 'sum',
  DEFAULT_BINARY_OPERATORS: '+',
  DEFAULT_UNARY_OPERATORS: 'sin',
})) {
  show(
    name,
    'Check whether ' + op + ' is in the operator list.',
    name + ".includes('" + op + "')",
    true
  );
}
for (const [name, digits] of Object.entries({
  CATALAN: '0.915966',
  catalanConstant: '0.915966',
  efimovFactor: '22.700000',
  eulergamma: '0.577216',
  fineStructure: '0.007297',
  sackurTetrode: '-1.164871',
  weakMixingAngle: '0.223050',
})) {
  show(name, 'Display the constant to six decimal places.', name + '.toFixed(6)', digits);
}

function sample(key, caption, input, output) {
  const id = key.includes('/') ? key : 'functions/' + key;
  classExamples[id] = { caption, input, output };
}
function compat(name, caption, input, output) {
  sample('compat/' + name, caption, input, output);
}
for (const pkg of ['functions', 'compat']) {
  sample(
    pkg + '/FibonacciHeap',
    'Extract the entry with the smaller priority.',
    `const queue = new FibonacciHeap();
queue.insert(7, 'later');
queue.insert(2, 'first');
console.log(queue.extractMinimum()?.value);`,
    'first'
  );
  sample(
    pkg + '/Spa',
    'Read an entry of a sparse accumulator.',
    `const entries = new Spa();
entries.set(2, 5);
console.log(entries.get(2));`,
    '5'
  );
}
compat(
  'create',
  'Build a math instance containing addition.',
  `import { addDependencies } from '@danielsimonjr/mathts-compat';
const math = create(addDependencies);
console.log(math.add(2, 3));`,
  '5'
);
for (const name of ['DenseMatrix', 'SparseMatrix'])
  show(
    'compat/' + name,
    'Read the second entry of the first row.',
    'new ' + name + '([[0, 2], [3, 0]]).get([0, 1])',
    2
  );
show(
  'compat/sparse',
  'Read the storage format of a new sparse matrix.',
  'sparse([[0, 1]]).storage()',
  'sparse'
);
show(
  'compat/column',
  'Extract the second column by its zero-based index.',
  'JSON.stringify(column([[1, 2], [3, 4]], 1))',
  '[[2],[4]]'
);
show(
  'compat/row',
  'Extract the first row by its zero-based index.',
  'JSON.stringify(row([[1, 2], [3, 4]], 0))',
  '[[1,2]]'
);
show('compat/factorial', 'Count the orderings of five items.', 'factorial(5)', 120);
show('compat/isBounded', 'Test an unbounded value.', 'isBounded(Infinity)', false);
show('compat/isFinite', 'Test a finite real value.', 'isFinite(12.5)', true);
show(
  'compat/isFraction',
  'Check whether a decimal literal is a Fraction object.',
  'isFraction(0.25)',
  false
);
show(
  'compat/Range',
  'Generate the odd integers below 7.',
  'JSON.stringify(new Range(1, 7, 2).toArray())',
  '[1,3,5]'
);
show('compat/Chain', 'Read the initial value of a chain.', 'new Chain(15).done()', 15);
compat(
  'Matrix',
  'Check a concrete matrix against its base class.',
  `import { DenseMatrix } from '@danielsimonjr/mathts-compat';
console.log(new DenseMatrix([[1]]) instanceof Matrix);`,
  'true'
);
compat(
  'subset',
  'Select the second entry of a vector.',
  `import { index } from '@danielsimonjr/mathts-compat';
console.log(subset([5, 8], index(1)));`,
  '8'
);
compat(
  'solveODE',
  'Integrate a constant rate over one time unit.',
  `const solution = solveODE(() => [3], [0, 1], [2]);
if (solution && typeof solution === 'object' && 'y' in solution && Array.isArray(solution.y)) {
  console.log(solution.y.at(-1)[0]);
}`,
  '5'
);
compat(
  'slu',
  'Find a sparse factorization of a diagonal matrix.',
  `import { sparse } from '@danielsimonjr/mathts-compat';
const lu = slu(sparse([[2, 0], [0, 3]]), 0, 1);
console.log(lu.U.get([0, 0]));`,
  '2'
);
for (const [name, args, expected, caption] of [
  [
    'resolve',
    "parse('a + b'), new Map([['a', 4]])",
    '4 + b',
    'Replace the known symbol while keeping the other variable.',
  ],
  ['simplifyConstant', "parse('2 + 3')", '5', 'Fold a constant expression.'],
  ['simplifyCore', "parse('x + 0')", 'x', 'Eliminate an additive identity.'],
])
  compat(
    name,
    caption,
    `import { parse } from '@danielsimonjr/mathts-compat';
console.log(String(${name}(${args})));`,
    expected
  );
for (const name of ['coreFractionToMathjs', 'coreFractionToCompatFraction']) {
  compat(
    name,
    'Convert an exact fraction and inspect its denominator.',
    `import { Fraction } from '@danielsimonjr/mathts-core';
const value = ${name}(new Fraction(2, 3));
console.log(String(value.d));`,
    '3'
  );
}
for (const name of ['mathjsToCoreFraction', 'compatFractionToCoreFraction']) {
  compat(
    name,
    'Convert a compatibility fraction to a core fraction.',
    `import { Fraction } from '@danielsimonjr/mathts-compat';
const value = ${name}(new Fraction(3, 4));
console.log(value.toString());`,
    '0.75'
  );
}
compat(
  'factory',
  'Define a factory with no dependencies.',
  `const answer = factory('answer', [], () => 42);
console.log(answer({}));`,
  '42'
);
show(
  'compat/Help',
  'Create a short help entry and read its name.',
  "new Help({ name: 'twice', description: 'Double a number.' }).toJSON().name",
  'twice'
);
for (const [name, args] of Object.entries({
  'compat/ArgumentsError': "'sum', 0, 1",
  'compat/IndexError': '5, 0, 4',
  'compat/DimensionError': '2, 3',
  'cas/NoClosedFormError': "'No symbolic solution'",
  PolynomialDegreeError: '',
  PolynomialSizeError: '',
  GL4ConvergenceError: '',
})) {
  const type = name.split('/').pop();
  show(name, 'Identify this error in a catch clause.', 'new ' + type + '(' + args + ').name', type);
}
show(
  'elementwise',
  'Square every entry of an array.',
  'JSON.stringify(elementwise(x => Number(x) ** 2)([2, 3]))',
  '[4,9]'
);
show(
  'partialFractions',
  'Count the terms after factoring a quadratic denominator.',
  "partialFractions('1/(x^2-1)', 'x').terms.length",
  2
);
show(
  'permute',
  'Swap the first two positions with a cycle.',
  `JSON.stringify(permute([1, 2, 3], { type: 'Cycles', cycles: [[0, 1]] }))`,
  '[2,1,3]'
);
sample(
  'numericJacobian',
  'Estimate the derivative of a square at 3.',
  `const jac = numericJacobian(([x]) => [x * x], [3]);
console.log(Number(jac[0][0]).toFixed(2));`,
  '6.00'
);
show(
  'nodeOperations',
  'Wrap a number in an expression node.',
  'String(nodeOperations.wrapInNode(4))',
  4
);
show(
  'simplifyUtil',
  'Check whether addition can commute.',
  "simplifyUtil.isCommutative('add')",
  true
);
show('nothing', 'Inspect the tag on the missing-element sentinel.', 'nothing.kind', 'Nothing');
show(
  'EVALUATE_SCOPE_OMIT',
  'Check whether evaluation itself is excluded from the expression scope.',
  "EVALUATE_SCOPE_OMIT.has('evaluate')",
  true
);
show(
  'Help',
  'Read the name stored in a help entry.',
  "new Help({ name: 'square' }).toJSON().name",
  'square'
);
for (const key of [
  'cas/CAS_BATCH_THRESHOLD',
  'ARRAY_WORKER_THRESHOLD',
  'CENTRALITY_WORKER_THRESHOLD',
  'GAUSS_WORKER_THRESHOLD',
  'WASM_INTERP_THRESHOLD',
]) {
  const name = key.split('/').pop();
  show(
    key,
    'Check whether a batch of 100 items reaches the size cutoff.',
    '100 >= ' + name,
    !['ARRAY_WORKER_THRESHOLD', 'WASM_INTERP_THRESHOLD'].includes(name)
  );
}
show(
  'cryptographicEllipticCurveNames',
  'Check the spelling of a named curve in the catalog.',
  "cryptographicEllipticCurveNames.includes('P-256')",
  true
);

for (const [name, method] of [
  ['AffineStateSpaceModel', 'affineStateSpaceModel'],
  ['NonlinearStateSpaceModel', 'nonlinearStateSpaceModel'],
]) {
  const terms =
    name === 'AffineStateSpaceModel'
      ? "a: ['-x'], b: [['1']], c: ['x'], d: [['0']]"
      : "f: ['-x^2 + u'], g: ['x']";
  sample(
    'cas/' + name,
    'Build a single-state model and evaluate its rate of change at x = 2 and u = 3.',
    `import { ${method} } from '@danielsimonjr/mathts-cas';
const model = ${method}({ ${terms} }, ['x'], ${name === 'AffineStateSpaceModel' ? "{ inputs: ['u'] }" : "['u']"});
if (model instanceof ${name}) console.log(model.dynamics([2], [3])[0]);`,
    name === 'AffineStateSpaceModel' ? '1' : '-1'
  );
}
show(
  'cas/SymMatrixExpr',
  'Represent a symbolic 2 by 3 matrix and transpose it.',
  "new SymMatrixExpr({ op: 'variable', name: 'A' }, [2, 3]).transpose().toString()",
  "A.'"
);
sample(
  'cas/SymMatrixFunction',
  'Apply a matrix-valued function to a column vector.',
  `import { SymMatrixExpr } from '@danielsimonjr/mathts-cas';
const x = new SymMatrixExpr({ op: 'variable', name: 'x' }, [2, 1]);
const f = new SymMatrixFunction('f', [x], x.transpose());
console.log(f.call([[2], [3]]).toString());`,
  '[[2, 3]]'
);
show(
  'IntegralInterpolant',
  'Find the area under 2x between 0 and 1.',
  'new IntegralInterpolant(x => 2 * x, 0, 1).total.toFixed(3)',
  '1.000'
);
show(
  'griddedInterpolant',
  'Interpolate halfway between two grid values.',
  'new griddedInterpolant([0, 1], [3, 7]).evaluate(0.5)',
  5
);
show(
  'RegularGridInterpolator',
  'Interpolate halfway along a one-dimensional grid.',
  'new RegularGridInterpolator([[0, 1]], [3, 7]).evaluate([0.5])',
  5
);
show(
  'LSQUnivariateSpline',
  'Fit a line with no interior knots.',
  'new LSQUnivariateSpline([0, 1, 2, 3], [1, 3, 5, 7], []).evaluate(0.5).toFixed(2)',
  '2.00'
);
show(
  'BSplineCurve',
  'Find the midpoint of a linear spline in two dimensions.',
  'JSON.stringify(new BSplineCurve([0, 0, 1, 1], [[0, 2], [0, 4]], 1).evaluate(0.5))',
  '[1,2]'
);
show(
  'BSplineFunction',
  'Evaluate a straight line at its midpoint.',
  'JSON.stringify(new BSplineFunction([[0, 0], [1, 2], [2, 4], [3, 6]]).evaluate(0.5))',
  '[1.5,3]'
);
for (const name of ['BezierSurface', 'BSplineSurface']) {
  sample(
    name,
    'Evaluate a flat surface at its center.',
    `const points = [[[0, 0, 1], [0, 1, 1]], [[1, 0, 1], [1, 1, 1]]];
const surface = new ${name}(points);
console.log(JSON.stringify(surface.evaluate(0.5, 0.5)));`,
    '[0.5,0.5,1]'
  );
}
for (const name of [
  'LinearNDInterpolator',
  'CloughTocher2DInterpolator',
  'NearestNDInterpolator',
  'scatteredInterpolant',
]) {
  sample(
    name,
    'Recover a known value at a vertex of the triangle.',
    `const points = [[0, 0], [1, 0], [0, 1]];
const f = new ${name}(points, [3, 5, 7]);
console.log(Number(f.evaluate([1, 0])).toFixed(2));`,
    '5.00'
  );
}
show(
  'NdBSpline',
  'Evaluate a degree-one basis on a single interval.',
  'new NdBSpline([[0, 0, 1, 1]], [2, 6], 1).evaluate([0.5])',
  4
);
show(
  'NdPPoly',
  'Evaluate 2x + 1 on a single interval.',
  'new NdPPoly([[2], [1]], [[0, 1]]).evaluate([0.5])',
  2
);
show(
  'BivariateSpline',
  'Evaluate a bilinear patch at its center.',
  'new BivariateSpline([0, 0, 1, 1], [0, 0, 1, 1], [0, 1, 1, 2], 1, 1).ev(0.5, 0.5)',
  1
);
sample(
  'RectBivariateSpline',
  'Interpolate a plane sampled on a rectangular grid.',
  `const grid = [0, 1, 2, 3];
const z = grid.map(x => grid.map(y => x + y));
const fit = new RectBivariateSpline(grid, grid, z);
console.log(fit.ev(0.5, 1.5).toFixed(2));`,
  '2.00'
);
for (const name of ['LSQBivariateSpline', 'SmoothBivariateSpline']) {
  sample(
    name,
    'Fit the plane z = x + y to a set of samples.',
    `const x = Array.from({ length: 25 }, (_, i) => i % 5);
const y = x.map((_, i) => Math.floor(i / 5));
const z = x.map((v, i) => v + y[i]);
const fit = new ${name}(x, y, z${name.startsWith('LSQ') ? ', [], []' : ''});
console.log(fit.ev(0.5, 1.5).toFixed(2));`,
    '2.00'
  );
}
sample(
  'RectSphereBivariateSpline',
  'Recover a constant field on a latitude and longitude grid in radians.',
  `const theta = [0.4, 1, 1.6, 2, 2.5, 3];
const phi = [0, 1, 2, 3, 4, 5];
const field = theta.map(() => phi.map(() => 2));
const fit = new RectSphereBivariateSpline(theta, phi, field);
console.log(fit.ev(1, 2).toFixed(2));`,
  '2.00'
);
for (const name of ['SmoothSphereBivariateSpline', 'LSQSphereBivariateSpline']) {
  sample(
    name,
    'Fit a constant field sampled in spherical coordinates.',
    `const theta = Array.from({ length: 100 }, (_, i) => 0.15 + 0.3 * (i % 10));
const phi = theta.map((_, i) => 0.6 * Math.floor(i / 10));
const values = theta.map(() => 2);
const fit = new ${name}(theta, phi, values${name.startsWith('LSQ') ? ', [1, 2], [1, 2, 3, 4, 5]' : ', { s: 1 }'});
console.log(fit.ev(1, 2).toFixed(2));`,
    '2.00'
  );
}
sample(
  'PolynomialSeries',
  'Check the common base class of a polynomial in the power basis.',
  `import { Polynomial } from '@danielsimonjr/mathts-functions';
console.log(new Polynomial([1, 2]) instanceof PolynomialSeries);`,
  'true'
);
sample(
  'FitType',
  'Build a library fit type for a straight line.',
  `import { fittype } from '@danielsimonjr/mathts-functions';
console.log(fittype('poly1') instanceof FitType);`,
  'true'
);
sample(
  'CurveFitObject',
  'Evaluate the fitted line y = 2x + 1 at x = 3.',
  `import { fittype } from '@danielsimonjr/mathts-functions';
const line = new CurveFitObject(fittype('poly1'), [2, 1]);
console.log(line.evaluate(3));`,
  '7'
);
sample(
  'SurfaceFitObject',
  'Evaluate the plane z = 1 + 2x + 3y.',
  `import { fittype } from '@danielsimonjr/mathts-functions';
const plane = new SurfaceFitObject(fittype('poly11'), [1, 2, 3]);
console.log(plane.evaluate(1, 2));`,
  '9'
);
sample(
  'NonLinearModel',
  'Estimate the scale of a quadratic model.',
  `const fit = new NonLinearModel([1, 2, 3, 4], [2, 8, 18, 32], 'b1*x1^2', [1]);
console.log(fit.beta[0].toFixed(2));`,
  '2.00'
);
show(
  'PolynomialDenseOutput',
  'Interpolate from 0 with a constant derivative of 2.',
  'new PolynomialDenseOutput(0, 1, [0], [[2]]).evaluate(0.5)[0]',
  1
);
show(
  'HermiteDenseOutput',
  'Recover the midpoint using endpoint values and derivatives.',
  'new HermiteDenseOutput(0, 1, [0], [2], [2], [2]).evaluate(0.5)[0]',
  1
);
sample(
  'DenseOutput',
  'Use a Hermite interpolant as dense output for one step.',
  `import { HermiteDenseOutput } from '@danielsimonjr/mathts-functions';
const step = new HermiteDenseOutput(0, 1, [0], [2], [2], [2]);
if (step instanceof DenseOutput) console.log(step.evaluate(0.5)[0]);`,
  '1'
);
sample(
  'OdeSolution',
  'Interpolate within one completed step.',
  `import { HermiteDenseOutput } from '@danielsimonjr/mathts-functions';
const step = new HermiteDenseOutput(0, 1, [0], [2], [2], [2]);
console.log(new OdeSolution([0, 1], [step]).evaluate(0.25)[0]);`,
  '0.5'
);
sample(
  'OdeSolver',
  'Integrate a constant rate to the final time.',
  `const solver = new OdeSolver(() => [2], 0, [1], 1);
solver.solve();
console.log(solver.y[0].toFixed(2));`,
  '3.00'
);
sample(
  'IvpSolution',
  'Read the initial state from a solution with no steps.',
  `const solution = new IvpSolution([0], [], [3]);
console.log(solution.eval(0)[0]);`,
  '3'
);
sample(
  'ODEResults',
  'Evaluate an integrated trajectory halfway through the interval.',
  `import { solveIvp } from '@danielsimonjr/mathts-functions';
const result = solveIvp(() => [2], [0, 1], [1], { denseOutput: true });
const solution = new ODEResults(result);
console.log(solution.evaluate(0.5)[0].toFixed(2));`,
  '2.00'
);
sample(
  'addVertex',
  'Split the lower edge of a rectangle in two.',
  `import { fegeometry } from '@danielsimonjr/mathts-functions';
const rect = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
console.log(addVertex(rect, [1, 0]).NumVertices);`,
  '5'
);
sample(
  '$Assumptions',
  'Check whether a symbol has a positivity assumption in the current session.',
  `console.log($Assumptions.has('x', 'positive'));`
);
sample(
  'importFactory',
  'Register a numeric constant in a new JavaScript namespace. The current TypeScript declaration expects a dispatcher with an additional signatures property.',
  `import { typed } from '@danielsimonjr/mathts-core';
const math = {
  expression: { transform: {}, mathWithTransform: {} },
  emit() {}
};
const register = importFactory(typed, factory => factory.fn, math, {});
register({ dozen: 12 });
console.log(Reflect.get(math, 'dozen'));`,
  '12'
);
classExamples['functions/importFactory'].language = 'js';
