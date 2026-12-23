/**
 * Global optimization (issue #1637): stochastic, deterministic, surrogate, multi-start and
 * multi-objective search.
 *
 * @packageDocumentation
 */

export type { LocalSearchOptions, SearchBounds, SearchConstraintFields } from './search-support.js';

export { basinhopping } from './basin-hopping.js';
export type { BasinStep, BasinhoppingOptions } from './basin-hopping.js';

export { dualAnnealing } from './dual-annealing.js';
export type { DualAnnealingOptions } from './dual-annealing.js';

export { direct } from './dividing-rectangles.js';
export type { DirectOptions } from './dividing-rectangles.js';

export { brute } from './grid-search.js';
export type { BruteOptions, BruteResult, GridRange } from './grid-search.js';

export { shgo } from './simplicial-homology.js';
export type { ShgoOptions, ShgoResult } from './simplicial-homology.js';

export type { CrossoverKind, GeneticOperatorOptions } from './genetic-operators.js';
export { ga } from './genetic-search.js';
export type { GaOptions, GaResult } from './genetic-search.js';

export { gamultiobj, paretosearch } from './pareto-search.js';
export type {
  GamultiobjOptions,
  ParetoSearchResult,
  ParetosearchOptions,
} from './pareto-search.js';

export { particleswarm } from './particle-swarm.js';
export type { ParticleswarmOptions, SearchResult } from './particle-swarm.js';

export { simulannealbnd } from './bounded-annealing.js';
export type { AnnealingState, SimulannealbndOptions } from './bounded-annealing.js';

export { patternsearch } from './pattern-search.js';
export type { PatternsearchOptions } from './pattern-search.js';

export { packfcn, surrogateopt } from './surrogate-search.js';
export type { PackedValue, SurrogateoptOptions } from './surrogate-search.js';

export {
  CustomStartPointSet,
  GlobalOptimSolution,
  GlobalSearch,
  MultiStart,
  RandomStartPointSet,
  createOptimProblem,
  listStartPoints,
  run,
} from './multi-start.js';
export type {
  GlobalSearchOptions,
  LocalSolverName,
  MultiStartOptions,
  MultiStartResult,
  OptimProblemFields,
  OptimProblemStructure,
  RandomStartPointSetOptions,
  StartPointSet,
} from './multi-start.js';
