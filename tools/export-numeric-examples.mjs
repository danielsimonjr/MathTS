/** Concrete examples that use the named import on the corresponding reference page. */
const example = (caption, input, output) => ({ caption, input, output });

function seeded(name, output) {
  return example(
    'Reproduce the first three values from a fixed seed.',
    `const bits = new ${name}(42);
const draws = Array.from({ length: 3 }, () => bits.nextDouble().toFixed(6));
console.log(draws.join(', '));`,
    output
  );
}

const triangle = `const mesh = new FEMesh({
  dimension: 2,
  nodes: [[0, 1, 0], [0, 0, 1]],
  elements: [[1], [2], [3]],
  geometricOrder: 'linear',
  maxElementSize: Math.SQRT2,
  minElementSize: 1,
  elementRegions: [1]
});`;
const withMesh = `import { FEMesh } from '@danielsimonjr/mathts-functions';

${triangle}`;

const optimImport = "import { optimvar } from '@danielsimonjr/mathts-functions';";
const globalProblem = `const problem = createOptimProblem('fmincon', {
  objective: x => (x[0] - 1) ** 2,
  x0: [0], lb: [-2], ub: [2]
});`;

// Give each handler a real v2 workbook and call the public handler directly.
// An explicit scope keeps the calculation independent of ambient state.
function cellExample(handler, caption, content, output, scope = '{}', display = 'result') {
  const yaml = JSON.stringify({
    version: '2.0',
    cells: [{ id: 'sample', [handler.replace(/CellHandler$/, '')]: content }],
  });
  return example(
    caption,
    `import { parseWorkbook } from '@danielsimonjr/mathts-workbook';

const { workbook } = parseWorkbook('${yaml}');
if (!workbook) throw new Error('Invalid workbook');
const result = await ${handler}.execute(workbook.cells[0], {
  workbook,
  backend: 'js',
  scope: ${scope}
});
console.log(${display});`,
    output
  );
}

export const numericExamples = {
  'autograd/DualTensor': example(
    'Trace a unit perturbation through the square function.',
    `const x = new DualTensor([1], new Float64Array([3]), new Float64Array([1]));
const y = x.square();
console.log(y.primal[0], y.tangent[0]);`,
    '9 6'
  ),
  'autograd/Tape': example(
    'Pause recording for a calculation and verify that it resumes afterward.',
    `const tape = new Tape();
const inside = tape.noGrad(() => tape.recording);
console.log(inside, tape.recording);`,
    'false true'
  ),
  'autograd/TapedTensor': example(
    'Record an input vector and compute the sum of its squares.',
    `import { Tape } from '@danielsimonjr/mathts-autograd';
import { Tensor } from '@danielsimonjr/mathts-tensor';

const tape = new Tape();
const x = TapedTensor.fromTensorAsInput(new Tensor([2], new Float64Array([3, 4])), tape);
console.log(x.mul(x).sum().data[0]);`,
    '25'
  ),
  'autograd/derivative': example(
    'Differentiate the square function at three.',
    `console.log(derivative(x => x.mul(x), 3));`,
    '6'
  ),
  'autograd/jacobian': example(
    'Differentiate the componentwise square of a two-element vector.',
    `console.log(JSON.stringify(jacobian(x => x.mul(x), [2, 3])));`,
    '[[4,0],[0,6]]'
  ),
  'evaluator/createEvaluate': example(
    'Bind a variable at evaluation time and reuse the evaluator.',
    `const evaluate = createEvaluate();
console.log(evaluate('x ^ 2 + 1', { x: 3 }), evaluate('x ^ 2 + 1', { x: 4 }));`,
    '10 17'
  ),
  'functions/AnalyticGeometry': example(
    'Recover the area of a rectangle from its decomposed edges.',
    `import { decsg, geometryFromEdges } from '@danielsimonjr/mathts-functions';

const { dl } = decsg([3, 4, 0, 2, 2, 0, 0, 0, 3, 3]);
const geometry = geometryFromEdges(dl);
console.log(geometry instanceof AnalyticGeometry, geometry.area(1));`,
    'true 6'
  ),
  'functions/BFGS': example(
    'Estimate the curvature of a one-dimensional quadratic from a step and gradient difference.',
    `const update = new BFGS();
update.initialize(1, 'hess');
update.update([1], [4]);
console.log(update.getMatrix()[0][0]);`,
    '4'
  ),
  'functions/BayesianMaximizationObject': example(
    'Search a bounded interval for the peak of a concave quadratic.',
    `import { bayesianMaximization } from '@danielsimonjr/mathts-functions';

const result = bayesianMaximization(x => 10 - (x[0] - 2) ** 2, [[0, 4]], {
  seed: 7, initialPoints: 5, maxIterations: 15
});
console.log(result instanceof BayesianMaximizationObject, result.maximumValue > 9.8);`,
    'true true'
  ),
  'functions/BayesianMinimizationObject': example(
    'Locate a quadratic minimum and check the estimated position.',
    `import { bayesianMinimization } from '@danielsimonjr/mathts-functions';

const result = bayesianMinimization(x => (x[0] - 1) ** 2, [[0, 2]], {
  seed: 7, initialPoints: 5, maxIterations: 15
});
console.log(result instanceof BayesianMinimizationObject, result.minimumPoint[0].toFixed(1));`,
    'true 1.0'
  ),
  'functions/BoundaryMeshRegion': example(
    'Compare boundary length with the area enclosed by a square.',
    `const region = new BoundaryMeshRegion(
  [[0, 0], [2, 0], [2, 2], [0, 2]],
  [[0, 1], [1, 2], [2, 3], [3, 0]]
);
console.log(region.regionMeasure, region.enclosedMeasure);`,
    '8 4'
  ),
  'functions/BroydenFirst': example(
    'Update a scalar Jacobian approximation after moving from zero to one.',
    `const jac = new BroydenFirst();
jac.setup([0], [0], x => [3 * x[0]]);
jac.update([1], [3]);
console.log(jac.matvec([2])[0].toFixed(1));`,
    '6.0'
  ),
  'functions/DelayStateSpaceModel': example(
    'Introduce a one-second lag in the state feedback term.',
    `import { delayss } from '@danielsimonjr/mathts-functions';

const model = delayss([[0]], [[1]], [[1]], null, [{ delay: 1, a: [[-1]] }]);
console.log(model instanceof DelayStateSpaceModel, model.terms[0].delay);`,
    'true 1'
  ),
  'functions/DescriptorStateSpaceModel': example(
    'Set the coefficient of the state derivative in a scalar descriptor system.',
    `const model = new DescriptorStateSpaceModel([[-1]], [[1]], [[1]], null, [[2]]);
console.log(model.E[0][0]);`,
    '2'
  ),
  'functions/DiscreteGeometry': example(
    'Extract the boundary of a single triangular element.',
    `import { geometryFromMesh } from '@danielsimonjr/mathts-functions';

const shape = geometryFromMesh([[0, 0], [1, 0], [0, 1]], [[1, 2, 3]]);
console.log(shape instanceof DiscreteGeometry, shape.NumEdges);`,
    'true 3'
  ),
  'functions/DiscreteInputOutputModel': example(
    'Use the preceding input to form the second output.',
    `const model = new DiscreteInputOutputModel([
  u => u[0],
  (u, past) => u[0] + past[0][0]
], 1, 1);
console.log(JSON.stringify(model.respond([3, 4])));`,
    '[[3],[7]]'
  ),
  'functions/EigenResults': example(
    'Retrieve the nodal amplitudes of a single stored mode.',
    `${withMesh}
const modes = new EigenResults(mesh, [4], [[1, 0, -1]]);
console.log(modes.getNodalVector().join(', '));`,
    '1, 0, -1'
  ),
  'functions/EquationProblem': example(
    'Solve a linear equation in one unknown.',
    `${optimImport}

const x = optimvar('x');
const problem = new EquationProblem({ equations: x.times(2).eq(8) });
console.log(problem.solve().sol.x);`,
    '4'
  ),
  'functions/ExtendedKalmanFilter': example(
    'Predict the next state for a scalar process that doubles at each step.',
    `const filter = new ExtendedKalmanFilter(x => [2 * x[0]], x => [x[0]], [3]);
console.log(filter.predict().state[0].toFixed(2));`,
    '6.00'
  ),
  'functions/FEMesh': example(
    'Build one triangle with one-based node indices.',
    `${triangle}
console.log(mesh.NumNodes, mesh.NumElements);`,
    '3 1'
  ),
  'functions/FEModel': example(
    'Configure a steady thermal model on a rectangular plate.',
    `const model = new FEModel({
  AnalysisType: 'thermalSteady',
  Geometry: { shape: 'rectangle', x: [0, 2], y: [0, 1] }
});
console.log(model.AnalysisType, model.NumEquations);`,
    'thermalSteady 1'
  ),
  'functions/FrequencyResponseDataModel': example(
    'Create a single-channel response at two angular frequencies.',
    `import { frd } from '@danielsimonjr/mathts-functions';

const model = frd([1, 0.5], [1, 10]);
console.log(model instanceof FrequencyResponseDataModel, model.frequency.join(', '));`,
    'true 1, 10'
  ),
  'functions/GlobalOptimSolution': example(
    'Identify the coordinates and objective of the best local minimum.',
    `import { createOptimProblem, MultiStart } from '@danielsimonjr/mathts-functions';

${globalProblem}
const [best] = new MultiStart().run(problem, 4).solutions;
console.log(best instanceof GlobalOptimSolution, best.X[0].toFixed(2), best.Fval.toFixed(2));`,
    'true 1.00 0.00'
  ),
  'functions/GlobalSearch': example(
    'Locate the minimum of a bounded quadratic after screening trial points.',
    `import { createOptimProblem } from '@danielsimonjr/mathts-functions';

${globalProblem}
const search = new GlobalSearch({ numTrialPoints: 20, numStageOnePoints: 5 });
console.log(search.run(problem).x[0].toFixed(2));`,
    '1.00'
  ),
  'functions/HessianUpdateStrategy': example(
    'Initialize a concrete strategy and apply its initial Hessian to a vector.',
    `import { BFGS } from '@danielsimonjr/mathts-functions';

const strategy = new BFGS();
strategy.initialize(2, 'hess');
console.log(strategy instanceof HessianUpdateStrategy, strategy.dot([3, 4]).join(', '));`,
    'true 3, 4'
  ),
  'functions/InfeasibleSubset': example(
    'Find the lower bound involved in a conflict with an inequality.',
    `const conflict = new InfeasibleSubset(true, [
  { group: 'lower', index: 0, name: 'x >= 4' },
  { group: 'ineqlin', index: 0, name: 'x <= 2' }
]);
console.log(conflict.indices('lower').join(', '));`,
    '0'
  ),
  'functions/IntegerConstraint': example(
    'Assign distinct variable indices to integer and semi-integer domains.',
    `const domains = new IntegerConstraint({ integer: [0, 2], semiInteger: [1] });
console.log(domains.integer.join(', '));`,
    '0, 2'
  ),
  'functions/InverseJacobian': example(
    'Recover a step from the change in a linear residual.',
    `import { BroydenFirst } from '@danielsimonjr/mathts-functions';

const jac = new BroydenFirst();
jac.setup([0], [0], x => [2 * x[0]]);
jac.update([1], [2]);
const inverse = new InverseJacobian(jac);
console.log(inverse.matvec([6])[0].toFixed(1));`,
    '3.0'
  ),
  'functions/KrylovJacobian': example(
    'Estimate the derivative of a square using a Jacobian-vector product.',
    `const jac = new KrylovJacobian();
jac.setup([3], [9], x => [x[0] ** 2]);
console.log(jac.matvec([1])[0].toFixed(3));`,
    '6.000'
  ),
  'functions/LbfgsInvHessProduct': example(
    'Apply a limited-memory inverse Hessian using one stored correction pair.',
    `const inverse = new LbfgsInvHessProduct([[1, 0]], [[2, 0]]);
console.log(inverse.matvec([4, 3]).join(', '));`,
    '2, 3'
  ),
  'functions/LinearConstraint': example(
    'Measure the slack between a weighted sum and its upper bound.',
    `const budget = new LinearConstraint([[1, 2]], 0, 10);
console.log(budget.residual([2, 3]).upper[0]);`,
    '2'
  ),
  'functions/MultiStart': example(
    'Run four local searches and compare their best solution.',
    `import { createOptimProblem } from '@danielsimonjr/mathts-functions';

${globalProblem}
const result = new MultiStart().run(problem, 4);
console.log(result.localSolverTotal, result.x[0].toFixed(2));`,
    '4 1.00'
  ),
  'functions/OptimWarmStart': example(
    'Save a starting point independently of subsequent edits to its coordinates.',
    `const x = [2, 3];
const start = new OptimWarmStart(x);
x[0] = 9;
console.log(start.x.join(', '));`,
    '2, 3'
  ),
  'functions/OptimizationConstraint': example(
    'Measure how much a trial point exceeds a shared budget.',
    `${optimImport}

const x = optimvar('x', 2);
const budget = x.sum().le(5);
console.log(budget instanceof OptimizationConstraint, budget.infeasibility({ x: [3, 4] }));`,
    'true 2'
  ),
  'functions/OptimizationEquality': example(
    'Check the residual when a variable must equal ten.',
    `${optimImport}

const target = optimvar('x').eq(10);
console.log(target instanceof OptimizationEquality, target.infeasibility({ x: 7 }));`,
    'true 3'
  ),
  'functions/OptimizationExpression': example(
    'Evaluate the squared distance to a target value.',
    `${optimImport}

const x = optimvar('x');
const cost = x.minus(3).power(2);
console.log(cost instanceof OptimizationExpression, cost.evaluate({ x: 5 }));`,
    'true 4'
  ),
  'functions/OptimizationExpressionArray': example(
    'Fill a two-element expression with a variable and its square.',
    `import { optimexpr, optimvar } from '@danielsimonjr/mathts-functions';

const x = optimvar('x');
const terms = optimexpr(2);
terms.set(0, x);
terms.set(1, x.power(2));
console.log(terms instanceof OptimizationExpressionArray, JSON.stringify(terms.evaluate({ x: 3 })));`,
    'true [3,9]'
  ),
  'functions/OptimizationInequality': example(
    'Check feasibility on both sides of a lower bound.',
    `${optimImport}

const limit = optimvar('x').ge(2);
console.log(limit instanceof OptimizationInequality, limit.infeasibility({ x: 1 }), limit.infeasibility({ x: 4 }));`,
    'true 1 0'
  ),
  'functions/OptimizationProblem': example(
    'Evaluate the objective and a named capacity constraint at a trial point.',
    `${optimImport}

const x = optimvar('x');
const problem = new OptimizationProblem({ objective: x.power(2), constraints: { capacity: x.le(4) } });
const trial = problem.evaluate({ x: 5 });
console.log(trial.objective, trial.infeasibility.capacity);`,
    '25 1'
  ),
  'functions/OptimizationValues': example(
    'Compare objective values at two trial points.',
    `import { optimproblem, optimvalues, optimvar } from '@danielsimonjr/mathts-functions';

const x = optimvar('x');
const problem = optimproblem({ objective: x.power(2) });
const trials = optimvalues(problem, [{ x: 1 }, { x: 3 }]);
console.log(trials instanceof OptimizationValues, trials.at(0).objective, trials.at(1).objective);`,
    'true 1 9'
  ),
  'functions/OptimizationVariable': example(
    'Evaluate a squared norm at the specified vector of coordinates.',
    `${optimImport}

const x = optimvar('x', 2);
console.log(x instanceof OptimizationVariable, x.power(2).sum().evaluate({ x: [3, 4] }));`,
    'true 25'
  ),
  'functions/OptimizeResult': example(
    'Inspect the solution returned by a local minimizer.',
    `import { minimizeResult } from '@danielsimonjr/mathts-functions';

const result = minimizeResult(x => (x[0] - 2) ** 2, [0]);
console.log(result instanceof OptimizeResult, result.x[0].toFixed(2));`,
    'true 2.00'
  ),
  'functions/PDEGeometry': example(
    'Inspect the dimension and number of faces of a solid block.',
    `import { multicuboid } from '@danielsimonjr/mathts-functions';

const block = multicuboid(2, 3, 4);
console.log(block instanceof PDEGeometry, block.Dimension, block.NumFaces);`,
    'true 3 6'
  ),
  'functions/PDEInterpolant': example(
    'Interpolate the linear field x + y inside a triangular element.',
    `import { FEMesh } from '@danielsimonjr/mathts-functions';

const mesh = new FEMesh({
  dimension: 2,
  nodes: [[0, 1, 0], [0, 0, 1]],
  elements: [[1], [2], [3]],
  geometricOrder: 'linear',
  maxElementSize: Math.SQRT2,
  minElementSize: 1,
  elementRegions: [1]
});
const field = new PDEInterpolant(mesh, [0, 1, 1]);
console.log(field.evaluate(0.25, 0.5));`,
    '0.75'
  ),
  'functions/PDEModel': example(
    'Set the size of a coupled two-equation PDE system.',
    `const model = new PDEModel(2);
console.log(model.PDESystemSize);`,
    '2'
  ),
  'functions/ParticleFilter': example(
    'Initialize a seeded particle cloud and check that its weights sum to one.',
    `const filter = new ParticleFilter(
  x => [x[0]],
  (x, y) => Math.exp(-0.5 * (x[0] - y[0]) ** 2),
  { seed: 7 }
);
filter.initialize(128, [0], 1);
console.log(filter.weights.reduce((a, b) => a + b, 0));`,
    '1'
  ),
  'functions/PidController': example(
    'Build a proportional-integral controller and inspect its form.',
    `import { pid } from '@danielsimonjr/mathts-functions';

const controller = pid(2, 0.5);
console.log(controller instanceof PidController, controller.form, controller.dof);`,
    'true parallel 1'
  ),
  'functions/RandomStartPointSet': example(
    'Generate repeatable trial points and verify that each is within bounds.',
    `import { createOptimProblem } from '@danielsimonjr/mathts-functions';

${globalProblem}
const points = new RandomStartPointSet({ numStartPoints: 8, seed: 17 }).list(problem);
console.log(points.length, points.every(([x]) => x >= -2 && x <= 2));`,
    '8 true'
  ),
  'functions/ReducedStructuralModel': example(
    'Solve a one-mode static system and reconstruct the three nodal values.',
    `import { FEMesh } from '@danielsimonjr/mathts-functions';

const mesh = new FEMesh({
  dimension: 2,
  nodes: [[0, 1, 0], [0, 0, 1]],
  elements: [[1], [2], [3]],
  geometricOrder: 'linear',
  maxElementSize: Math.SQRT2,
  minElementSize: 1,
  elementRegions: [1]
});
const model = new ReducedStructuralModel({
  K: [[4]], M: [[1]], C: [[0]], F: [8],
  Basis: [[0, 1, 0]], DirichletLift: [0, 0, 0],
  NaturalFrequencies: [2], Mesh: mesh, NumEquations: 1
});
console.log(model.solveStatic().u.join(', '));`,
    '0, 2, 0'
  ),
  'functions/ReducedThermalModel': example(
    'Reconstruct the steady temperatures relative to a fixed boundary value.',
    `import { FEMesh } from '@danielsimonjr/mathts-functions';

const mesh = new FEMesh({
  dimension: 2,
  nodes: [[0, 1, 0], [0, 0, 1]],
  elements: [[1], [2], [3]],
  geometricOrder: 'linear',
  maxElementSize: Math.SQRT2,
  minElementSize: 1,
  elementRegions: [1]
});
const model = new ReducedThermalModel({
  K: [[2]], M: [[1]], F: [10],
  Basis: [[0, 1, 0]], DirichletLift: [20, 20, 20],
  Eigenvalues: [2], Mesh: mesh
});
console.log(model.solveSteady().T.join(', '));`,
    '20, 25, 20'
  ),
  'functions/RootResults': example(
    'Find the positive square root of two with a bracketed scalar solver.',
    `import { rootScalar } from '@danielsimonjr/mathts-functions';

const result = rootScalar(x => x * x - 2, { bracket: [1, 2] });
console.log(result instanceof RootResults, result.converged, result.root.toFixed(5));`,
    'true true 1.41421'
  ),
  'functions/SR1': example(
    'Update an inverse Hessian approximation and apply it to a gradient.',
    `const update = new SR1({ initScale: 1 });
update.initialize(1, 'inv_hess');
update.update([1], [2]);
console.log(update.dot([6])[0]);`,
    '3'
  ),
  'functions/SecondOrderConeConstraint': example(
    'Measure how far a point lies outside a disk of radius two.',
    `const disk = new SecondOrderConeConstraint([[1, 0], [0, 1]], [0, 0], [0, 0], -2);
console.log(disk.violation([3, 4]));`,
    '3'
  ),
  'functions/SensitivityAnalysis': example(
    'Minimize a linear objective with an active upper constraint.',
    `const analysis = new SensitivityAnalysis([-2], { A: [[1]], b: [4], lb: [0] });
console.log(analysis.x[0], analysis.fun);`,
    '4 -8'
  ),
  'functions/StationaryResults': example(
    'Read back a scalar solution at the three mesh nodes.',
    `import { FEMesh } from '@danielsimonjr/mathts-functions';

const mesh = new FEMesh({
  dimension: 2,
  nodes: [[0, 1, 0], [0, 0, 1]],
  elements: [[1], [2], [3]],
  geometricOrder: 'linear',
  maxElementSize: Math.SQRT2,
  minElementSize: 1,
  elementRegions: [1]
});
const solution = new StationaryResults(mesh, [10, 15, 20]);
console.log(solution.getNodalVector().join(', '));`,
    '10, 15, 20'
  ),
  'functions/TimeDependentResults': example(
    'Read the first equation at the second stored time.',
    `import { FEMesh } from '@danielsimonjr/mathts-functions';

const mesh = new FEMesh({
  dimension: 2,
  nodes: [[0, 1, 0], [0, 0, 1]],
  elements: [[1], [2], [3]],
  geometricOrder: 'linear',
  maxElementSize: Math.SQRT2,
  minElementSize: 1,
  elementRegions: [1]
});
const solution = new TimeDependentResults(mesh, [[0, 0, 0], [2, 3, 4]], [0, 1]);
console.log(solution.getNodalVector(1, 2).join(', '));`,
    '2, 3, 4'
  ),
  'functions/UnscentedKalmanFilter': example(
    'Predict the next state for a scalar process that doubles at each step.',
    `const filter = new UnscentedKalmanFilter(x => [2 * x[0]], x => [x[0]], [3]);
console.log(filter.predict().state[0].toFixed(2));`,
    '6.00'
  ),
  'geometry/AlphaShape': example(
    'Measure the area enclosed by a triangular sample.',
    `const shape = new AlphaShape([[0, 0], [3, 0], [0, 4]], 3);
console.log(shape.area());`,
    '6'
  ),
  'geometry/ConvexHull': example(
    'Discard the interior point when tracing a square boundary.',
    `const hull = new ConvexHull([[0, 0], [2, 0], [2, 2], [0, 2], [1, 1]]);
console.log(hull.vertices.length);`,
    '4'
  ),
  'geometry/Delaunay': example(
    'Check whether two query points fall inside a triangle.',
    `const mesh = new Delaunay([[0, 0], [2, 0], [0, 2]]);
console.log(mesh.find_simplex([0.5, 0.5]) >= 0, mesh.find_simplex([2, 2]) >= 0);`,
    'true false'
  ),
  'geometry/DelaunayTriangulation': example(
    'Count the boundary edges of a planar triangular mesh.',
    `const mesh = new DelaunayTriangulation([[0, 0], [2, 0], [0, 1]]);
console.log(mesh.freeBoundary().length);`,
    '3'
  ),
  'geometry/EARTH_RADIUS_KM': example(
    'Estimate the equator length using the mean radius in kilometers.',
    `console.log(Math.round(2 * Math.PI * EARTH_RADIUS_KM));`,
    '40030'
  ),
  'geometry/KDTree': example(
    'Find the closest sample to a point on the horizontal axis.',
    `const tree = new KDTree([[0, 0], [4, 0], [8, 1]]);
const nearest = tree.query([3, 0]);
if ('index' in nearest) console.log(nearest.index, nearest.distance);`,
    '1 1'
  ),
  'geometry/MASS_PROPERTY_SHAPES': example(
    'Check whether a sphere is a supported shape.',
    `console.log(MASS_PROPERTY_SHAPES.some(shape => shape.type === 'sphere'));`,
    'true'
  ),
  'geometry/Polyshape': example(
    'Calculate the area and perimeter of a rectangle.',
    `const shape = Polyshape.fromRings([[[0, 0], [3, 0], [3, 2], [0, 2]]]);
console.log(shape.area(), shape.perimeter());`,
    '6 10'
  ),
  'geometry/RigidTransform': example(
    'Translate a point and recover it with the inverse transform.',
    `const shift = RigidTransform.from_translation([10, 0, -1]);
const moved = shift.apply([1, 2, 3]);
console.log(moved.join(', '));
console.log(shift.inv().apply(moved).join(', '));`,
    '11, 2, 2\n1, 2, 3'
  ),
  'geometry/Rotation': example(
    'Turn the positive x-axis a quarter turn about the z-axis.',
    `const turn = Rotation.from_rotvec([0, 0, Math.PI / 2]);
console.log(turn.apply([1, 0, 0]).map(Math.round).join(', '));`,
    '0, 1, 0'
  ),
  'geometry/RotationSpline': example(
    'Interpolate the rotation angle halfway through a quarter turn.',
    `import { Rotation } from '@danielsimonjr/mathts-geometry';

const end = Rotation.from_rotvec([0, 0, Math.PI / 2]);
const path = new RotationSpline([0, 2], [Rotation.identity(), end]);
console.log(Math.round(path.evaluate(1).magnitude() * 180 / Math.PI));`,
    '45'
  ),
  'geometry/Triangulation': example(
    'Measure the combined area of two triangles that form a rectangle.',
    `const points = [[0, 0], [2, 0], [2, 1], [0, 1]];
const mesh = new Triangulation([[0, 1, 2], [0, 2, 3]], points);
console.log(mesh.totalMeasure());`,
    '2'
  ),
  'geometry/Voronoi': example(
    'Find the unique point equidistant from the three sites of a triangle.',
    `const diagram = new Voronoi([[0, 0], [2, 0], [0, 2]]);
console.log(diagram.vertices[0].join(', '));`,
    '1, 1'
  ),
  'geometry/cKDTree': example(
    'Count the points within one unit of the origin.',
    `const tree = new cKDTree([[0, 0], [0.5, 0], [3, 1]]);
console.log(tree.query_ball_point([0, 0], 1).length);`,
    '2'
  ),
  'image/SHAPE_FEATURE_COLUMNS': example(
    'Locate both centroid coordinates in a region feature vector.',
    `console.log(SHAPE_FEATURE_COLUMNS.indexOf('centroidX'), SHAPE_FEATURE_COLUMNS.indexOf('centroidY'));`,
    '0 1'
  ),
  'plot/VERSION': example(
    'Include the installed plot version in the figure metadata.',
    `const metadata = { renderer: 'MathTS Plot', version: VERSION };
console.log(JSON.stringify(metadata));`
  ),
  'plot/area': example(
    'Render a filled profile as an SVG graphic.',
    `const svg = area([0, 1, 2], [0, 3, 0]);
console.log(svg.includes('<svg'));`,
    'true'
  ),
  'plot/histogram': example(
    'Bin six values into three intervals and check the SVG output.',
    `const svg = histogram([1, 1, 2, 3, 4, 4], { bins: 3 });
console.log(svg.includes('<svg'));`,
    'true'
  ),
  'plot/step': example(
    'Draw a signal that changes at discrete sample times.',
    `const svg = step([0, 1, 2, 3], [0, 2, 2, 1]);
console.log(svg.includes('<svg'));`,
    'true'
  ),
  'signal/ChirpZTransform': example(
    'Read the zero-frequency coefficient of a constant signal.',
    `const transform = new ChirpZTransform(4);
const spectrum = transform.transform([2, 2, 2, 2]);
console.log(spectrum[0].re.toFixed(1));`,
    '8.0'
  ),
  'signal/DigitalFilter': example(
    'Apply a two-sample moving average with zero initial state.',
    `const average = new DigitalFilter({ b: [0.5, 0.5] });
console.log(average.filter([2, 4, 6, 8]).join(', '));`,
    '1, 3, 5, 7'
  ),
  'signal/ShortTimeFFT': example(
    'Find the spacing of time frames and frequency bins.',
    `const transform = new ShortTimeFFT([1, 1, 1, 1], 2, 8);
console.log(transform.deltaT, transform.deltaF);`,
    '0.25 2'
  ),
  'signal/ZoomFFT': example(
    'Compute a narrow frequency band using eight sample points.',
    `const zoom = new ZoomFFT(4, [0, 1], { m: 8, fs: 4 });
const spectrum = zoom.transform([1, 0, -1, 0]);
console.log(spectrum.length);`,
    '8'
  ),
  'statistics/AcceleratedLifeModel': example(
    'Estimate a failure-time acceleration factor between two stress levels.',
    `import { fitacclife } from '@danielsimonjr/mathts-statistics';

const model = fitacclife([10, 11, 9, 5, 6, 4], [1, 1, 1, 2, 2, 2]);
console.log(model instanceof AcceleratedLifeModel, model.accelFactor(1, 2).toFixed(2));`,
    'true 1.89'
  ),
  'statistics/BitGenerator': example(
    'Use a seeded PCG64 generator through the base interface.',
    `import { PCG64 } from '@danielsimonjr/mathts-statistics';

const bits = new PCG64(17);
const sample = bits.nextDouble();
console.log(bits instanceof BitGenerator, sample >= 0 && sample < 1);`,
    'true true'
  ),
  'statistics/BootstrapMethod': example(
    'Configure a repeatable percentile bootstrap.',
    `const method = new BootstrapMethod({ nResamples: 2000, seed: 42, method: 'percentile' });
console.log(method.method, method.nResamples);`,
    'percentile 2000'
  ),
  'statistics/CensoredData': example(
    'Mark the final observation as right-censored.',
    `const data = CensoredData.rightCensored([2, 5, 7], [false, false, true]);
console.log(data.length, data.numCensored());`,
    '3 1'
  ),
  'statistics/ClassifierFunction': example(
    'Fit a nearest-neighbor classifier and predict the class of a new point.',
    `import { trainClassifier } from '@danielsimonjr/mathts-statistics';

const model = trainClassifier([[0], [1], [4], [5]], ['A', 'A', 'B', 'B'], {
  method: 'knn', k: 1
});
console.log(model instanceof ClassifierFunction, model.predict([3.8]));`,
    'true B'
  ),
  'statistics/ClusterNode': example(
    'Merge two leaves at distance three and count their members.',
    `const pair = new ClusterNode(2, new ClusterNode(0), new ClusterNode(1), 3);
console.log(pair.isLeaf(), pair.getCount());`,
    'false 2'
  ),
  'statistics/Covariance': example(
    'Whiten a vector by dividing each coordinate by its standard deviation.',
    `const model = Covariance.fromDiagonal([4, 9]);
console.log(model.whiten([2, 6]).join(', '));`,
    '1, 2'
  ),
  'statistics/CoxModel': example(
    'Compare estimated hazards for two groups of observations.',
    `import { fitcox } from '@danielsimonjr/mathts-statistics';

const model = fitcox([0, 1, 0, 1, 0, 1], [1, 3, 5, 2, 6, 4]);
console.log(model instanceof CoxModel, model.hazardRatio([1], [0]).ratio.toFixed(2));`,
    'true 3.35'
  ),
  'statistics/DIST_WORKER_THRESHOLD': example(
    'Check whether a distribution batch reaches the worker threshold.',
    `const size = 512;
console.log(size >= DIST_WORKER_THRESHOLD);`,
    'false'
  ),
  'statistics/DisjointSet': example(
    'Connect two vertices while keeping a third vertex separate.',
    `const groups = new DisjointSet(['a', 'b', 'c']);
groups.merge('a', 'b');
console.log(groups.connected('a', 'b'), groups.connected('a', 'c'));`,
    'true false'
  ),
  'statistics/ExhaustiveSearcher': example(
    'Locate the sample nearest to the query point.',
    `const searcher = new ExhaustiveSearcher([[0, 0], [2, 0], [5, 0]]);
const nearest = searcher.knnsearch([[2.1, 0]], { k: 1 });
console.log(nearest.idx[0][0], nearest.dist[0][0].toFixed(1));`,
    '1 0.1'
  ),
  'statistics/Generator': example(
    'Produce repeatable uniform samples by supplying a seeded bit generator.',
    `import { PCG64 } from '@danielsimonjr/mathts-statistics';

const rng = new Generator(new PCG64(17));
console.log(Array.from(rng.random(3), x => x.toFixed(4)).join(', '));`,
    '0.8451, 0.1610, 0.5577'
  ),
  'statistics/Halton': example(
    'Inspect the first two points of an unscrambled Halton sequence.',
    `const engine = new Halton(2, { scramble: false });
console.log(JSON.stringify(engine.random(2)));`,
    '[[0,0],[0.5,0.3333333333333333]]'
  ),
  'statistics/HamiltonianSampler': example(
    'Locate the mode of a standard normal density using its gradient.',
    `const sampler = new HamiltonianSampler(
  ([x]) => [-0.5 * x * x, [-x]],
  [2]
);
console.log(sampler.estimateMAP().xhat[0].toFixed(3));`,
    '0.000'
  ),
  'statistics/HnswSearcher': example(
    'Locate the sample nearest to the query point.',
    `const searcher = new HnswSearcher([[0, 0], [2, 0], [5, 0]]);
const nearest = searcher.knnsearch([[2.1, 0]], { k: 1 });
console.log(nearest.idx[0][0], nearest.dist[0][0].toFixed(1));`,
    '1 0.1'
  ),
  'statistics/LatinHypercube': example(
    'Verify that four samples occupy four different first-coordinate strata.',
    `const points = new LatinHypercube(2, { seed: 17 }).random(4);
const strata = points.map(point => Math.floor(4 * point[0]));
console.log(strata.sort().join(', '));`,
    '0, 1, 2, 3'
  ),
  'statistics/MRG32k3a': seeded('MRG32k3a', '0.004376, 0.096996, 0.075537'),
  'statistics/MT19937': seeded('MT19937', '0.541994, 0.619667, 0.057370'),
  'statistics/MonteCarloMethod': example(
    'Divide a simulation into equal batches to bound memory use.',
    `const method = new MonteCarloMethod({ nResamples: 10000, batch: 500 });
console.log(method.nResamples / (method.batch ?? method.nResamples));`,
    '20'
  ),
  'statistics/MultinomialQMC': example(
    'Check that every sample assigns all ten trials to the three categories.',
    `const model = new MultinomialQMC([0.2, 0.3, 0.5], 10, { seed: 7 });
console.log(model.random(4).map(row => row.reduce((a, b) => a + b, 0)).join(', '));`,
    '10, 10, 10, 10'
  ),
  'statistics/MultivariateNormalQMC': example(
    'Draw four two-dimensional Gaussian samples and inspect their shape.',
    `const samples = new MultivariateNormalQMC([1, 2], { seed: 7 }).random(4);
console.log(samples.length, samples[0].length);`,
    '4 2'
  ),
  'statistics/NUMBER_ARITH': example(
    'Find the lower sample index for a 75th percentile on five equally spaced points.',
    `const p = NUMBER_ARITH.ratio(3, 4);
console.log(NUMBER_ARITH.floor(NUMBER_ARITH.mul(5 - 1, p)));`,
    '3'
  ),
  'statistics/PCG64': seeded('PCG64', '0.773956, 0.438878, 0.858598'),
  'statistics/PCG64DXSM': seeded('PCG64DXSM', '0.668401, 0.006805, 0.657998'),
  'statistics/PermutationMethod': example(
    'Plan a permutation test with independent samples.',
    `const method = new PermutationMethod({ nResamples: 999, permutationType: 'independent' });
console.log(method.permutationType, method.nResamples);`,
    'independent 999'
  ),
  'statistics/Philox': seeded('Philox', '0.086078, 0.141557, 0.270093'),
  'statistics/PoissonDisk': example(
    'Verify the distance between the first two points for a minimum radius of 0.1.',
    `const engine = new PoissonDisk(2, { radius: 0.1, seed: 7 });
const [a, b] = engine.random(2);
console.log(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 0.1);`,
    'true'
  ),
  'statistics/QMCEngine': example(
    'Use a concrete Sobol engine and reset its sample counter.',
    `import { Sobol } from '@danielsimonjr/mathts-statistics';

const engine = new Sobol(2);
engine.random(4);
console.log(engine instanceof QMCEngine, engine.numGenerated);
engine.reset();
console.log(engine.numGenerated);`,
    'true 4\n0'
  ),
  'statistics/RandStream': example(
    'Reset a stream and repeat its first draw.',
    `const stream = new RandStream('mt19937ar', { seed: 42 });
const first = stream.rand();
stream.reset();
console.log(stream.rand() === first);`,
    'true'
  ),
  'statistics/RepeatedMeasuresModel': example(
    'Compute the mean at each of two measurement times.',
    `import { fitrm } from '@danielsimonjr/mathts-statistics';

const model = fitrm([[1, 4], [2, 5], [3, 6]]);
console.log(model instanceof RepeatedMeasuresModel, model.measureMeans().join(', '));`,
    'true 2, 5'
  ),
  'statistics/SFC64': seeded('SFC64', '0.529936, 0.378249, 0.945412'),
  'statistics/SeedSequence': example(
    'Create two child sequences for independent simulations.',
    `const [left, right] = new SeedSequence(42).spawn(2);
console.log(left.generateState(1)[0], right.generateState(1)[0]);`,
    '2684470948 4091952314'
  ),
  'statistics/Sobol': example(
    'Generate four points as a balanced base-two block.',
    `const engine = new Sobol(2, { scramble: false });
console.log(JSON.stringify(engine.randomBase2(2)));`,
    '[[0,0],[0.5,0.5],[0.75,0.25],[0.25,0.75]]'
  ),
  'statistics/cummax': example(
    'Track the highest temperature seen so far.',
    `console.log(cummax([18, 24, 21, 26]).join(', '));`,
    '18, 24, 24, 26'
  ),
  'statistics/cummin': example(
    'Keep the fastest lap time through each lap.',
    `console.log(cummin([64, 61, 62, 59]).join(', '));`,
    '64, 61, 61, 59'
  ),
  'statistics/cumprod': example(
    'Accumulate the number of choices across three stages.',
    `console.log(cumprod([2, 3, 4]).join(', '));`,
    '2, 6, 24'
  ),
  'statistics/cumtrapz': example(
    'Integrate a line sampled at unit intervals.',
    `console.log(cumtrapz([0, 2, 4, 6]).join(', '));`,
    '0, 1, 4, 9'
  ),
  'statistics/logsumexp': example(
    'Combine two large log weights without overflowing.',
    `console.log(logsumexp([1000, 1000]).toFixed(4));`,
    '1000.6931'
  ),
  'statistics/mldivide': example(
    'Solve a diagonal linear system with the unknown column on the right.',
    `const x = mldivide([[2, 0], [0, 4]], [6, 8]);
console.log(JSON.stringify(x));`,
    '[3,2]'
  ),
  'statistics/mrdivide': example(
    'Solve for the row vector that gives [6, 8] after right multiplication.',
    `const x = mrdivide([[6, 8]], [[2, 0], [0, 4]]);
console.log(JSON.stringify(x));`,
    '[[3,2]]'
  ),
  'statistics/softmax': example(
    'Turn log weights in a 1 to 3 ratio into probabilities.',
    `console.log(softmax([0, Math.log(3)]).map(x => x.toFixed(2)).join(', '));`,
    '0.25, 0.75'
  ),
  'typed-function/NoMatchingSignatureError': example(
    'Explain why an input type did not match the registered signature.',
    `const error = new NoMatchingSignatureError('square', ['string'], ['number']);
console.log(error.message);`,
    'No matching signature found for square(string). Available signatures: number'
  ),
  'typed-function/TYPED_FUNCTION_TYPE': example(
    'Tag a custom vector so a type test can identify it without checking its constructor name.',
    `import { createRobustTypeTest } from '@danielsimonjr/mathts-typed-function';

const vector = { [TYPED_FUNCTION_TYPE]: 'Vector2', x: 3, y: 4 };
const isVector = createRobustTypeTest('Vector2', 'isVector2');
console.log(isVector(vector));`,
    'true'
  ),
  'typed-function/TypeConversionError': example(
    'Preserve the original reason for a failed conversion.',
    `const cause = new Error('Expected a decimal numeral');
const error = new TypeConversionError('string', 'number', cause);
console.log(error.message);`,
    'Cannot convert from string to number: Expected a decimal numeral'
  ),
  'workbook/CellHandlerRegistry': example(
    'Register just the handlers allowed by a text preview.',
    `import { markdownCellHandler, equationCellHandler } from '@danielsimonjr/mathts-workbook';

const registry = new CellHandlerRegistry();
registry.register(markdownCellHandler).register(equationCellHandler);
console.log(registry.has('equation'), registry.has('code'));`,
    'true false'
  ),
  'workbook/CompiledExpressionCache': example(
    'Evaluate the same expression with different values of x.',
    `const cache = new CompiledExpressionCache(8);
const square = cache.get('x ^ 2');
console.log(square.evaluate({ x: 3 }), square.evaluate({ x: 5 }), cache.size);`,
    '9 25 1'
  ),
  'workbook/SUPPORTED_CELL_TYPES': example(
    'Check whether a version 1 workbook can contain a tensor cell.',
    "console.log(SUPPORTED_CELL_TYPES.includes('tensor'));",
    'false'
  ),
  'workbook/V2_SUPPORTED_CELL_TYPES': example(
    'List the cell types added in version 2.',
    `import { SUPPORTED_CELL_TYPES } from '@danielsimonjr/mathts-workbook';

const added = V2_SUPPORTED_CELL_TYPES.filter(type => !SUPPORTED_CELL_TYPES.includes(type));
console.log(added.join(', '));`,
    'tensor, export, import'
  ),
  'workbook/buildRenderDoc': example(
    'Read a stored output for display without executing the code cell.',
    `import { parseWorkbook } from '@danielsimonjr/mathts-workbook';

const { workbook } = parseWorkbook('cells: [{ id: area, code: "6 * 7", output: 42 }]');
if (!workbook) throw new Error('Invalid workbook');
const doc = buildRenderDoc(workbook, null);
console.log(doc.cells[0].id, doc.cells[0].output);`,
    'area 42'
  ),
  'workbook/codeCellHandler': cellExample(
    'codeCellHandler',
    'Calculate an area from values supplied by the caller.',
    'width * height',
    '42',
    '{ width: 6, height: 7 }'
  ),
  'workbook/dataCellHandler': cellExample(
    'dataCellHandler',
    'Read a YAML sequence as an array of measured values.',
    '[12, 14, 19]',
    '[12,14,19]',
    '{}',
    'JSON.stringify(result)'
  ),
  'workbook/equationCellHandler': cellExample(
    'equationCellHandler',
    'Pass an equation to a renderer as source text.',
    'a^2 + b^2 = c^2',
    'a^2 + b^2 = c^2'
  ),
  'workbook/exportCellHandler': cellExample(
    'exportCellHandler',
    'Check the output target without writing a file.',
    { format: 'json', target: 'reports/data.json' },
    'true reports/data.json',
    '{}',
    'result.ready, result.target'
  ),
  'workbook/importCellHandler': cellExample(
    'importCellHandler',
    'Inspect the request without supplying an import resolver.',
    { from: './constants.mtsw', symbols: ['G'] },
    'G false',
    '{}',
    'result.symbols[0], result.resolved'
  ),
  'workbook/markdownCellHandler': cellExample(
    'markdownCellHandler',
    'Keep the heading markup for later display.',
    '## Results',
    '## Results'
  ),
  'workbook/tensorCellHandler': cellExample(
    'tensorCellHandler',
    'Sum the diagonal of a matrix using a repeated index.',
    'trace := A_{ii}',
    '5',
    '{ A: [[1, 2], [3, 4]] }'
  ),
  'workbook/testCellHandler': cellExample(
    'testCellHandler',
    'Check a calculated value against a tolerance.',
    'abs(total - 42) < 0.01',
    'true',
    '{ total: 42.001 }'
  ),
  'workbook/visualizationCellHandler': cellExample(
    'visualizationCellHandler',
    'Forward a line chart specification to the rendering step.',
    { type: 'line', x: { data: [0, 1] }, y: { data: [2, 4] } },
    'true',
    '{}',
    'result === workbook.cells[0].content'
  ),
  'workbook/SCHEMA_VERSION': example(
    'Check that a client understands the major version of the JSON envelope.',
    `const supportedMajor = 1;
console.log(SCHEMA_VERSION.major === supportedMajor);`,
    'true'
  ),
  'workbook/Session': example(
    'Track a newly added cell that has not yet run.',
    `import { parseWorkbook } from '@danielsimonjr/mathts-workbook';

const session = new Session();
const { workbook } = parseWorkbook('cells: []');
if (!workbook) throw new Error('Invalid workbook');
session.workbook = workbook;
session.addCell({ id: 'square', type: 'code', content: '4 * 4' });
console.log(session.dirty, session.staleIds().join(', '));`,
    'true square'
  ),
  'workbook/VERSION': example(
    'Record the workbook engine version alongside a run identifier.',
    `const run = { id: 'trial-01', engine: VERSION };
console.log(JSON.stringify(run));`
  ),
  'workbook/WorkbookExecutor': example(
    'Execute a single calculation and read the result by cell ID.',
    `import { parseWorkbook } from '@danielsimonjr/mathts-workbook';

const { workbook } = parseWorkbook('cells: [{ id: total, code: "6 * 7" }]');
if (!workbook) throw new Error('Invalid workbook');
const executor = new WorkbookExecutor(workbook);
await executor.runAll();
console.log(executor.getOutput('total'));`,
    '42'
  ),
  'workbook/WorkbookTimeoutError': example(
    'Report the execution budget from a timeout error.',
    `const error = new WorkbookTimeoutError(250);
console.log(error.timeoutMs, 'ms');`,
    '250 ms'
  ),
  'workbook/topologicalSort': example(
    'Put the input cell before the calculation that depends on it.',
    `const nodes = new Map([
  ['total', { id: 'total', dependencies: ['price'], dependents: [] }],
  ['price', { id: 'price', dependencies: [], dependents: ['total'] }]
]);
console.log(topologicalSort(nodes).join(' -> '));`,
    'price -> total'
  ),
};
