/** Short entries for helpers and aliases without standalone function pages. */
export const guideNotes = {
  AbstractMutation:
    'Base class for weighted mutations in symbolic regression and scalar expression searches.',
  Akima1DInterpolator: 'Piecewise cubic interpolation with classic or modified Akima weights.',
  AnalyticGeometry:
    'Planar or solid geometry defined by boundary curves or analytic primitives for a PDE model.',
  BayesianMaximizationObject:
    'Best point, maximum value and fitted Gaussian process from Bayesian maximization.',
  BayesianMinimizationObject:
    'Best point, minimum value and fitted Gaussian process from Bayesian minimization.',
  BootstrapMethod:
    'Bootstrap confidence interval settings, including the interval method and resample count.',
  Chebyshev: 'Polynomial series in the first-kind Chebyshev basis.',
  CubicSpline: 'Piecewise cubic interpolation with continuous first and second derivatives.',
  Digraph: 'Immutable directed graph with vertices, edges and optional annotations.',
  DiscreteGeometry:
    'Geometry for a PDE model built from mesh elements, boundary facets or solid operations.',
  GL4ConvergenceError:
    'Failure of Picard iteration to converge during a fourth-order Gauss–Legendre step.',
  GlobalOptimSolution:
    'One distinct local solution and the starting points that led to it in a global search.',
  Hermite: 'Polynomial series in the physicists’ Hermite basis.',
  HermiteE: 'Polynomial series in the probabilists’ Hermite basis.',
  IntegerConstraint:
    'Variable indices subject to integer, semicontinuous or semi-integer constraints.',
  InterpolatedUnivariateSpline:
    'One-dimensional spline that passes through every supplied data point.',
  LSQBivariateSpline: 'Weighted least-squares spline surface with user-specified knots.',
  LSQSphereBivariateSpline:
    'Weighted least-squares bicubic spline on a sphere with user-specified knots.',
  Laguerre: 'Laguerre polynomial series with a configurable domain and window.',
  Legendre: 'Legendre polynomial series with a configurable domain and window.',
  LinAlgError:
    'Numeric error for singular matrices or failed convergence in linear algebra solvers.',
  MonteCarloMethod: 'Monte Carlo test settings, including the sample generator and resample count.',
  NoClosedFormError:
    'Error when a Laplace transform or its inverse falls outside the available symbolic rules.',
  NumericEquivalenceError:
    'Error for invalid numerical equivalence settings such as sampling domains or tolerances.',
  OptimWarmStart: 'Starting point and solver settings for reuse on a related optimization problem.',
  OptimizeResult:
    'Optimization solution, objective value, termination status and evaluation counts.',
  ParetoFrontError: 'Error for invalid scoring or model selection on a Pareto front.',
  PchipInterpolator: 'Piecewise cubic Hermite interpolation that preserves monotonicity.',
  PermutationMethod:
    'Permutation test settings, including the permutation type and resample count.',
  Polynomial:
    'Polynomial in the power basis with coefficients ordered from lowest to highest degree.',
  PolynomialDegreeError: 'Error when a symbolic polynomial would exceed degree 1,000.',
  PolynomialSizeError: 'Error when a symbolic polynomial would exceed 10,000 terms.',
  RectBivariateSpline: 'Tensor-product B-spline fitted to values on a rectangular grid.',
  RectSphereBivariateSpline:
    'Bicubic spline on a spherical grid of colatitudes and longitudes, periodic in longitude.',
  RootResults:
    'Estimated scalar root with convergence status, iteration count and function call count.',
  ScalarEvalError: 'Error when a node of a scalar expression cannot be evaluated.',
  SensitivityAnalysis:
    'Reduced costs, shadow prices and allowable coefficient changes for a linear program.',
  SmoothBivariateSpline:
    'Smoothing spline surface fitted to scattered planar samples with automatic knot selection.',
  SmoothSphereBivariateSpline: 'Bicubic smoothing spline for scattered samples on a sphere.',
  ZoomFFT: 'Reusable Fourier transform restricted to a chosen frequency band.',
  addVertex: 'Add a vertex to a graph or specify new vertex coordinates in a PDE geometry.',
  append: 'Add an element to a list or concatenate array data along an axis.',
  argpartition: 'Return the indices that place selected ranks in their sorted positions.',
  argsort: 'Return the indices that would sort the input.',
  arrayCat: 'Concatenate arrays along a chosen dimension.',
  arrayHorzcat: 'Concatenate arrays horizontally.',
  cKDTree: 'Spatial index for nearest-neighbor and radius searches over multidimensional points.',
  cat: 'Join inputs along the specified dimension.',
  chain: 'Start a sequence of operations on an initial value.',
  chol: 'Compute a Cholesky factorization.',
  createEqual: 'Builds an equality test for scalars and corresponding matrix entries.',
  createLargerEq: 'Builds a greater-than-or-equal test with configurable numerical tolerances.',
  createMax: 'Builds a maximum function for all values or a selected dimension.',
  createMean: 'Builds an arithmetic mean function for all values or a selected dimension.',
  createMin: 'Builds a minimum function for all values or a selected dimension.',
  createOptimProblem: 'Defines a local optimization problem for global or multistart search.',
  createStd: 'Builds a standard deviation function with selectable normalization.',
  createSum: 'Builds a summation function for all values or a selected dimension.',
  createUnit: 'Registers custom base or derived units with optional aliases, prefixes and offsets.',
  createVariance: 'Builds a variance function with selectable normalization.',
  cummax: 'Track the largest value seen so far along a sequence.',
  cummin: 'Track the smallest value seen so far along a sequence.',
  cumprod: 'Compute successive products along a sequence.',
  cumtrapz: 'Accumulate trapezoidal integrals over successive sample intervals.',
  deleteElements: 'Remove elements at selected positions.',
  eig: 'Compute eigenvalues and, when requested, eigenvectors.',
  elementwise: 'Apply a scalar function to corresponding entries.',
  eye: 'Construct an identity matrix or a rectangular array with ones on the main diagonal.',
  find: 'Locate nonzero entries, search for a constant by name or solve residual equations from an initial guess.',
  fold: 'Combine successive elements using an accumulator or a symbolic function.',
  gather: 'Group equivalent elements, optionally using a custom equality test.',
  gradient: 'Estimate derivatives from sampled values.',
  griddedInterpolant:
    'Reusable interpolator for data on a multidimensional grid with adjustable extrapolation.',
  horzcat: 'Join arrays side by side.',
  importFactory: 'Import a factory into a function scope.',
  insert: 'Insert values at selected positions.',
  last: 'Get the final element, with an optional fallback for an empty list.',
  length: 'Count top-level elements. An atomic value such as a number has length zero.',
  listFold: 'Reduce a list by updating an accumulator in order.',
  log: 'Compute a natural logarithm or specify a base.',
  log_softmax:
    'Compute log probabilities directly from a vector of scores. Also available as `logSoftmax`.',
  logsumexp: 'Compute the logarithm of a sum of exponentials using a numerically stable reduction.',
  mldivide: 'Solve a linear system with the unknown on the right of the coefficient matrix.',
  mpower: 'Raise a matrix to a power using matrix multiplication.',
  mrdivide: 'Solve a linear system with the unknown on the left of the coefficient matrix.',
  numericJacobian: 'Approximate the Jacobian of a vector-valued function at a point.',
  partialFractions: 'Decompose a rational expression into simpler fractions.',
  partition: 'Form blocks of a list or partition an array around selected ranks.',
  permute: 'Reorder entries by a permutation or rearrange array dimensions.',
  scatteredInterpolant:
    'Reusable interpolator for scattered data with natural neighbor interpolation available in 2D.',
  searchsorted: 'Find insertion positions that preserve sorted order.',
  softmax: 'Convert scores into probabilities that sum to one.',
  split: 'Group consecutive matching entries or split an array at specified boundaries.',
};
