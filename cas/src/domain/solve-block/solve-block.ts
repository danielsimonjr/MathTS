/**
 * Mathcad solve blocks: guess values and a region of constraints, with `find`, `minerr`,
 * `minimize`, `maximize` and `odesolve` over them.
 *
 * @packageDocumentation
 */

import { createSeededRng, Unit, type UnitInstance } from '@danielsimonjr/mathts-core';
import { DimensionError } from '@danielsimonjr/mathts-core/internal';
import {
  convertToUnitScale,
  derivedUnitScale,
  isUnitValue,
  offsetFreeUnit,
  unitToNumber,
  valuelessUnit,
  wrapUnit,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';
import { compileExpr } from '../../../../functions/src/support/evaluate.js';
import {
  assertKnownOptions,
  convergenceError,
} from '../../../../functions/src/numeric/optimize/validation.js';
import {
  SOLVE_BLOCK_METHODS,
  inequalityViolation,
  meets,
  minimizeObjective,
  residualNorm,
  solveEquations,
  type NumericBlock,
  type NumericSolution,
  type SolveBlockMethod,
} from './algorithms.js';
import { solveOdeBlock, type OdeBlockFunction, type OdeBlockOptions } from './ode-block.js';
import {
  compileFunction,
  compileText,
  flattenEntries,
  type CompiledConstraint,
  type SolveBlockFunction,
  type SolveBlockParameters,
} from './relations.js';
import { solveSymbolically, type SymbolicSolution } from './symbolic.js';
import {
  positiveTolerance,
  getSolveBlockTolerances,
} from '../../../../functions/src/numeric/optimize/solve-block-tolerances.js';
import {
  assertNames,
  layoutUnknowns,
  type SolveBlockGuess,
  type SolveBlockValues,
  type UnknownLayout,
} from './unknowns.js';

/** Random starts of a solve block, besides its guess values. */
export interface SolveBlockMultiStart {
  /** Number of random starts (default `20`). */
  starts?: number;
  /** Seed of the generator (default `0`): the same seed gives the same starts. */
  seed?: number | string;
  /**
   * Interval of the starts of an unknown, for each component of a vector. Without one, the starts
   * lie within `10 * max(|guess|, 1)` of the first guess.
   */
  region?: Readonly<Record<string, readonly [NumericOrUnit, NumericOrUnit]>>;
}

/** Definition of a {@link solveBlock}. */
export interface SolveBlockDefinition {
  /**
   * Guess values by name: numbers, Units, or vectors of them. An array of guesses starts from each
   * one; a function computes them from the parameters. Not needed for `odesolve`.
   */
  guesses?:
    | SolveBlockGuess
    | readonly SolveBlockGuess[]
    | ((parameters: SolveBlockParameters) => SolveBlockGuess | readonly SolveBlockGuess[]);
  /** Names of the unknowns (default: the names of the guesses). */
  unknowns?: readonly string[];
  /**
   * The `Given` region as text: equations `'x^2 + y = 3'` and inequalities `'0 <= x < 5'`. A strict
   * inequality counts as `<=`, because a constraint holds within `ctol`.
   */
  constraints?: readonly string[];
  /** Equations: text with `=`, or functions whose result must be zero. */
  equalities?: readonly (string | SolveBlockFunction)[];
  /** Inequalities: text, or functions whose result must not be positive. */
  inequalities?: readonly (string | SolveBlockFunction)[];
  /** Names that are given with each call, in the order of {@link SolveBlock.toFunction}. */
  parameters?: readonly string[];
  /** Constants and functions that the text may use. */
  constants?: Readonly<Record<string, unknown>>;
  /** Algorithm (default `'auto'`). */
  method?: SolveBlockMethod;
  /** Convergence tolerance (default: `TOL` of {@link setSolveBlockTolerances}). */
  tol?: number;
  /** Constraint tolerance (default: `CTOL`). */
  ctol?: number;
  /** Iteration limit of one start (default `500`). */
  maxIter?: number;
  /** Search from random starts as well: `true`, a number of starts, or options. */
  multiStart?: boolean | number | SolveBlockMultiStart;
  /**
   * Derivatives of the equations by the unknowns: entry `(i, j)` for equation `i` and component
   * `j` of the unknowns in their order, as numbers. With Units these are the units of the left
   * side of the equation and of the guess value. It replaces differences in `find`, `minerr` and
   * the constraints of `minimize`.
   */
  jacobian?: (
    values: SolveBlockValues,
    parameters: SolveBlockParameters
  ) => readonly (readonly number[])[];
}

/** Objective of `minimize` and `maximize` with its derivatives. */
export interface SolveBlockObjective {
  /** Text or function of the unknowns and parameters. */
  objective: string | SolveBlockFunction;
  /** First derivatives by the components of the unknowns, in their order. */
  gradient?: (
    values: SolveBlockValues,
    parameters: SolveBlockParameters
  ) => readonly NumericOrUnit[];
  /** Second derivatives; used by `'quasi-newton'` (as a trust-region Newton) and `'interior-point'`. */
  hessian?: (
    values: SolveBlockValues,
    parameters: SolveBlockParameters
  ) => readonly (readonly NumericOrUnit[])[];
}

/** Result of a solve block. */
export interface SolveBlockSolution {
  /** The solution by name, in the units of the guess values. */
  values: SolveBlockValues;
  /** 2-norm of the equation residuals, each in the unit of its equation. */
  residualNorm: number;
  /** Largest violation of an inequality, `0` when all hold. */
  constraintViolation: number;
  /** Value of the objective, for `minimize` and `maximize`. */
  objective?: NumericOrUnit;
  /** Whether the algorithm met its stopping test and the constraints hold within `ctol`. */
  converged: boolean;
  /** Iterations of the start that gave the solution. */
  iterations: number;
  /** The algorithm that gave the solution. */
  method: SolveBlockMethod;
  /** The distinct solutions of all starts, best first. */
  solutions: SolveBlockValues[];
}

/** A solve block, made by {@link solveBlock}. */
export interface SolveBlock {
  /**
   * Solve the equations subject to the inequalities (Mathcad `Find`).
   *
   * @throws NumericError when no start gives a solution within `ctol`
   */
  find(parameters?: SolveBlockParameters): SolveBlockSolution;
  /**
   * Minimize the sum of the squared equation residuals subject to the inequalities (Mathcad
   * `Minerr`). It returns the best compromise also when the equations have no solution.
   */
  minerr(parameters?: SolveBlockParameters): SolveBlockSolution;
  /** Minimize an objective subject to the constraints (Mathcad `Minimize`). */
  minimize(
    objective: string | SolveBlockFunction | SolveBlockObjective,
    parameters?: SolveBlockParameters
  ): SolveBlockSolution;
  /** Maximize an objective subject to the constraints (Mathcad `Maximize`). */
  maximize(
    objective: string | SolveBlockFunction | SolveBlockObjective,
    parameters?: SolveBlockParameters
  ): SolveBlockSolution;
  /**
   * Solve the equations symbolically (Mathcad `Find` with `→`). Parameters stay symbols, and every
   * constraint must be text. An inequality selects among the solutions, so it must be decidable.
   *
   * @returns One record per solution, with numbers or expression strings
   */
  findSymbolic(): SymbolicSolution[];
  /**
   * Solve differential equations of any order, given as text such as `"y''(t) + y(t) = sin(t)"`,
   * with conditions such as `"y(0) = 1"` at one end or at both ends (Mathcad `Odesolve`).
   *
   * @param name - The function to return, or a vector of them
   * @param options - The end `b` of the interval, and the settings of the solver
   */
  odesolve(
    name: string,
    options: OdeBlockOptions,
    parameters?: SolveBlockParameters
  ): OdeBlockFunction;
  odesolve(
    names: readonly string[],
    options: OdeBlockOptions,
    parameters?: SolveBlockParameters
  ): OdeBlockFunction[];
  /** The block as a function of its `parameters`, in their order. */
  toFunction(kind: 'find' | 'minerr'): (...args: unknown[]) => SolveBlockSolution;
  toFunction(
    kind: 'minimize' | 'maximize',
    objective: string | SolveBlockFunction | SolveBlockObjective
  ): (...args: unknown[]) => SolveBlockSolution;
}

const ALLOWED = new Set([
  'guesses',
  'unknowns',
  'constraints',
  'equalities',
  'inequalities',
  'parameters',
  'constants',
  'method',
  'tol',
  'ctol',
  'maxIter',
  'multiStart',
  'jacobian',
]);
const MULTI_START = new Set(['starts', 'seed', 'region']);
const OBJECTIVE = new Set(['objective', 'gradient', 'hessian']);

/** One run of a block: its constraints with the units that the first evaluation fixed. */
interface Run {
  readonly layout: UnknownLayout;
  readonly starts: number[][];
  readonly equations: (x: number[]) => number[];
  readonly inequalities: (x: number[]) => number[];
}

/**
 * Create a solve block (Mathcad): guess values, a region of constraints, and the functions that
 * solve it.
 *
 * The unknowns are numbers, Units or vectors, by name. A constraint is text in the syntax of
 * `evaluate`, or a function. Units convert: every unknown keeps the unit of its guess value, both
 * sides of a constraint must have one dimension, and a plain `0` is a zero of any dimension.
 *
 * @param definition - See {@link SolveBlockDefinition}
 * @returns The block; it holds no state between calls, so one block can solve many cases
 * @throws TypeError on an unknown option, a constraint of a wrong type, or a missing parameter
 * @throws RangeError on a tolerance or a count that is not positive
 *
 * @example
 * ```typescript
 * const block = solveBlock({
 *   guesses: { x: 1, y: 1 },
 *   constraints: ['x^2 + y^2 = r^2', 'y = 2 * x', 'x > 0'],
 *   parameters: ['r'],
 * });
 * block.find({ r: 5 }).values; // { x: 2.236..., y: 4.472... }
 * const f = block.toFunction('find');
 * f(10).values.x; // 4.472...
 * ```
 */
export function solveBlock(definition: SolveBlockDefinition): SolveBlock {
  const fn = 'solveBlock';
  if (definition === null || typeof definition !== 'object') {
    throw new TypeError(`${fn}: expected a definition object`);
  }
  assertKnownOptions(fn, definition, ALLOWED);
  const { constants = {}, jacobian, multiStart = false } = definition;
  const parameterNames = definition.parameters ?? [];
  assertNames(fn, 'parameters', parameterNames);
  if (definition.unknowns !== undefined) assertNames(fn, 'unknowns', definition.unknowns);
  const method = definition.method ?? 'auto';
  if (!SOLVE_BLOCK_METHODS.has(method)) {
    throw new TypeError(`${fn}: unknown method "${String(method)}"`);
  }
  const maxIter = definition.maxIter ?? 500;
  if (!Number.isInteger(maxIter) || maxIter < 1) {
    throw new RangeError(`${fn}: maxIter must be a positive integer`);
  }
  const texts = readTexts(fn, definition);
  for (const [name, f] of [
    ['tol', definition.tol],
    ['ctol', definition.ctol],
  ] as const) {
    if (f !== undefined) positiveTolerance(fn, name, f);
  }

  const limits = () => {
    const { TOL, CTOL } = getSolveBlockTolerances();
    return { tol: definition.tol ?? TOL, ctol: definition.ctol ?? CTOL, maxIter };
  };

  // The text of a differential equation does not compile as an algebraic one, so wait for a call.
  let compiled: CompiledConstraint[] | undefined;
  const constraintsOf = (): CompiledConstraint[] =>
    (compiled ??= [
      ...texts.flatMap((t) => compileText(fn, t, constants)),
      ...functionsOf(fn, 'eq', definition.equalities),
      ...functionsOf(fn, 'ineq', definition.inequalities),
    ]);

  const readParameters = (given: SolveBlockParameters = {}): SolveBlockParameters => {
    if (given === null || typeof given !== 'object') {
      throw new TypeError(`${fn}: the parameters must be an object`);
    }
    for (const name of Object.keys(given)) {
      if (!parameterNames.includes(name)) throw new TypeError(`${fn}: unknown parameter "${name}"`);
    }
    for (const name of parameterNames) {
      if (given[name] === undefined)
        throw new TypeError(`${fn}: the parameter "${name}" is missing`);
    }
    return { ...given };
  };

  const start = (parameters: SolveBlockParameters): Run => {
    const raw =
      typeof definition.guesses === 'function'
        ? definition.guesses(parameters)
        : definition.guesses;
    const guesses = (Array.isArray(raw) ? raw : [raw]) as readonly (SolveBlockGuess | undefined)[];
    const first = guesses[0];
    if (first === undefined || first === null || typeof first !== 'object') {
      throw new TypeError(`${fn}: the unknowns need guess values`);
    }
    const names = definition.unknowns ?? Object.keys(first);
    assertNames(fn, 'unknowns', names);
    if (names.length === 0) throw new RangeError(`${fn}: there is no unknown`);
    const clash = names.find((n) => parameterNames.includes(n));
    if (clash !== undefined) {
      throw new RangeError(`${fn}: "${clash}" is an unknown and a parameter`);
    }
    const layout = layoutUnknowns(fn, names, first);
    const starts = guesses.map((g) => layout.pack(g as SolveBlockGuess));
    if (multiStart !== false) starts.push(...randomStarts(fn, multiStart, layout, starts[0]));

    const region = (kind: 'eq' | 'ineq'): ((x: number[]) => number[]) => {
      const run = constraintsOf()
        .filter((c) => c.kind === kind)
        .map((c) => c.evaluator());
      return (x) => {
        const values = layout.unpack(x);
        return run.flatMap((f) => f(values, parameters));
      };
    };
    return { layout, starts, equations: region('eq'), inequalities: region('ineq') };
  };

  /** The numeric block of a run from one start. */
  const blockAt = (run: Run, x0: number[], parameters: SolveBlockParameters): NumericBlock => {
    const eq = run.equations([...x0]);
    const ineq = run.inequalities([...x0]);
    if (![...eq, ...ineq].every(Number.isFinite)) {
      throw new RangeError(`${fn}: a constraint is not finite at the guess values`);
    }
    return {
      equations: run.equations,
      inequalities: run.inequalities,
      equationCount: eq.length,
      inequalityCount: ineq.length,
      jacobian: jacobian && jacobianInNumbers(fn, jacobian, run.layout, eq.length, parameters),
      x0,
    };
  };

  /** Run `solve` from every start and keep the solutions that `accept` takes. */
  const search = (
    run: Run,
    solve: (x0: number[]) => Candidate,
    order: (a: Candidate, b: Candidate) => number
  ): Candidate[] => {
    const found: Candidate[] = [];
    let failure: unknown;
    run.starts.forEach((x0) => {
      try {
        found.push(solve(x0));
      } catch (error) {
        // One start may leave the domain of a function; the block fails when all of them fail.
        if (error instanceof TypeError || error instanceof DimensionError) throw error;
        failure ??= error;
      }
    });
    if (found.length === 0) throw failure;
    const best = found.reduce((a, b) => (order(b, a) < 0 ? b : a));
    return [best, ...found.filter((c) => c !== best).sort(order)];
  };

  const report = (run: Run, found: Candidate[]): SolveBlockSolution => {
    const best = found[0];
    const distinct: number[][] = [];
    for (const c of found) {
      if (c.acceptable && !distinct.some((x) => samePoint(x, c.solution.x))) {
        distinct.push(c.solution.x);
      }
    }
    return {
      values: run.layout.unpack(best.solution.x),
      residualNorm: residualNorm(best.block, best.solution.x),
      constraintViolation: inequalityViolation(best.block, best.solution.x),
      converged: best.solution.converged && best.acceptable,
      iterations: best.solution.iterations,
      method: best.solution.method,
      solutions: distinct.map((x) => run.layout.unpack(x)),
    };
  };

  const equationsRun = (exact: boolean, given?: SolveBlockParameters): SolveBlockSolution => {
    const caller = exact ? 'find' : 'minerr';
    const parameters = readParameters(given);
    const run = start(parameters);
    const settings = limits();
    const found = search(
      run,
      (x0) => {
        const block = blockAt(run, x0, parameters);
        if (block.equationCount === 0) {
          throw new TypeError(`${fn}.${caller}: the block has no equation`);
        }
        const solution = solveEquations(block, method, exact, settings);
        const acceptable = exact
          ? meets(block, solution.x, settings.ctol)
          : inequalityViolation(block, solution.x) <= settings.ctol;
        const rank = residualNorm(block, solution.x);
        return { block, solution, acceptable, rank: acceptable && exact ? 0 : rank };
      },
      byAcceptance
    );
    if (exact && !found[0].acceptable) {
      const { block, solution } = found[0];
      throw convergenceError(
        fn,
        `${fn}.find: no solution within ctol ${settings.ctol} (residual norm ` +
          `${residualNorm(block, solution.x)}, constraint violation ` +
          `${inequalityViolation(block, solution.x)}); try other guess values or multiStart`
      );
    }
    return report(run, found);
  };

  const extremum = (
    sign: 1 | -1,
    target: string | SolveBlockFunction | SolveBlockObjective,
    given?: SolveBlockParameters
  ): SolveBlockSolution => {
    const caller = sign === 1 ? 'minimize' : 'maximize';
    const spec: SolveBlockObjective =
      typeof target === 'object' && target !== null
        ? target
        : { objective: target as string | SolveBlockFunction };
    assertKnownOptions(`${fn}.${caller}`, spec, OBJECTIVE);
    const parameters = readParameters(given);
    const run = start(parameters);
    const settings = limits();
    const objective = objectiveInNumbers(`${fn}.${caller}`, spec, sign, run, constants, parameters);
    const found = search(
      run,
      (x0) => {
        const block = blockAt(run, x0, parameters);
        if (!Number.isFinite(objective.value(x0))) {
          throw new RangeError(`${fn}.${caller}: the objective is not finite at the guess values`);
        }
        const solution = minimizeObjective(objective, block, method, settings);
        const rank = objective.value(solution.x);
        const acceptable = Number.isFinite(rank) && meets(block, solution.x, settings.ctol);
        return { block, solution, acceptable, rank };
      },
      byAcceptance
    );
    const { solution, acceptable, rank } = found[0];
    if (!acceptable || rank < -1e100 || solution.x.some((v) => Math.abs(v) > 1e100)) {
      throw convergenceError(
        fn,
        acceptable
          ? `${fn}.${caller}: the objective is unbounded`
          : `${fn}.${caller}: no point meets the constraints within ctol ${settings.ctol}`
      );
    }
    // Other starts can end in a worse local extremum: these are not solutions.
    const level = 1e-6 * (1 + Math.abs(rank));
    const optimal = found.filter((c) => c.rank <= rank + level);
    return { ...report(run, optimal), objective: wrapUnit(sign * rank, objective.unit()) };
  };

  const block: SolveBlock = {
    find: (parameters) => equationsRun(true, parameters),
    minerr: (parameters) => equationsRun(false, parameters),
    minimize: (objective, parameters) => extremum(1, objective, parameters),
    maximize: (objective, parameters) => extremum(-1, objective, parameters),
    findSymbolic: () => {
      const { guesses, unknowns } = definition;
      const guess = Array.isArray(guesses) ? guesses[0] : guesses;
      const names = unknowns ?? (guess && typeof guess === 'object' ? Object.keys(guess) : []);
      if (names.length === 0) throw new TypeError(`${fn}.findSymbolic: name the unknowns`);
      return solveSymbolically(`${fn}.findSymbolic`, names, constraintsOf(), constants);
    },
    odesolve: ((
      names: string | readonly string[],
      options: OdeBlockOptions,
      parameters?: SolveBlockParameters
    ) => {
      if ([...(definition.equalities ?? []), ...(definition.inequalities ?? [])].some(isFunction)) {
        throw new TypeError(`${fn}.odesolve: every equation and condition must be text`);
      }
      const list = typeof names === 'string' ? [names] : names;
      assertNames(`${fn}.odesolve`, 'names', list);
      const scope = { ...constants, ...readParameters(parameters) };
      const { tol } = limits();
      const functions = solveOdeBlock(`${fn}.odesolve`, texts, list, { tol, ...options }, scope);
      return typeof names === 'string' ? functions[0] : functions;
    }) as SolveBlock['odesolve'],
    toFunction: (
      kind: 'find' | 'minerr' | 'minimize' | 'maximize',
      objective?: string | SolveBlockFunction | SolveBlockObjective
    ) => {
      if ((kind === 'minimize' || kind === 'maximize') !== (objective !== undefined)) {
        throw new TypeError(`${fn}.toFunction: only minimize and maximize take an objective`);
      }
      return (...args: unknown[]): SolveBlockSolution => {
        if (args.length !== parameterNames.length) {
          throw new TypeError(`${fn}: expected ${parameterNames.length} argument(s)`);
        }
        const given = Object.fromEntries(parameterNames.map((name, i) => [name, args[i]]));
        switch (kind) {
          case 'find':
          case 'minerr':
            return block[kind](given);
          case 'minimize':
          case 'maximize':
            return block[kind](
              objective as string | SolveBlockFunction | SolveBlockObjective,
              given
            );
          default:
            throw new TypeError(`${fn}.toFunction: unknown kind "${String(kind)}"`);
        }
      };
    },
  };
  return Object.freeze(block);
}

/** The end of one start. `rank` orders the candidates, lower first. */
interface Candidate {
  readonly block: NumericBlock;
  readonly solution: NumericSolution;
  readonly acceptable: boolean;
  readonly rank: number;
}

function byAcceptance(a: Candidate, b: Candidate): number {
  if (a.acceptable !== b.acceptable) return a.acceptable ? -1 : 1;
  return a.rank - b.rank;
}

function samePoint(a: readonly number[], b: readonly number[]): boolean {
  return a.every((v, i) => Math.abs(v - b[i]) <= 1e-6 * Math.max(1, Math.abs(v), Math.abs(b[i])));
}

const isFunction = (e: unknown): boolean => typeof e === 'function';

/** The text of the region, with the kind of an entry checked. */
function readTexts(fn: string, definition: SolveBlockDefinition): string[] {
  const out: string[] = [];
  for (const [name, entries] of [
    ['constraints', definition.constraints],
    ['equalities', definition.equalities],
    ['inequalities', definition.inequalities],
  ] as const) {
    if (entries === undefined) continue;
    if (!Array.isArray(entries)) throw new TypeError(`${fn}: ${name} must be an array`);
    for (const entry of entries as readonly unknown[]) {
      if (typeof entry === 'string') {
        out.push(entry);
      } else if (typeof entry !== 'function' || name === 'constraints') {
        const kinds = name === 'constraints' ? 'text' : 'text or functions';
        throw new TypeError(`${fn}: ${name} must hold ${kinds}`);
      }
    }
  }
  return out;
}

function functionsOf(
  fn: string,
  kind: 'eq' | 'ineq',
  entries: SolveBlockDefinition['equalities'] = []
): CompiledConstraint[] {
  return entries.flatMap((entry, i) =>
    typeof entry === 'function' ? [compileFunction(fn, kind, entry, i)] : []
  );
}

/** Seeded starts, uniform in the region of each unknown. */
function randomStarts(
  fn: string,
  spec: true | number | SolveBlockMultiStart,
  layout: UnknownLayout,
  first: readonly number[]
): number[][] {
  const options: SolveBlockMultiStart =
    typeof spec === 'object' ? spec : spec === true ? {} : { starts: spec };
  assertKnownOptions(`${fn}: multiStart`, options, MULTI_START);
  const { starts = 20, seed = 0, region = {} } = options;
  if (!Number.isInteger(starts) || starts < 1) {
    throw new RangeError(`${fn}: the number of starts must be a positive integer`);
  }
  for (const name of Object.keys(region)) {
    if (!layout.names.includes(name)) throw new TypeError(`${fn}: no unknown "${name}" in region`);
  }
  // Name of the unknown of each component.
  const values = layout.unpack(first);
  const owners = layout.names.flatMap((name) => {
    const v = values[name];
    return new Array<string>(Array.isArray(v) ? v.length : 1).fill(name);
  });
  const intervals = first.map((v, i): [number, number] => {
    const given = Object.hasOwn(region, owners[i]) ? region[owners[i]] : undefined;
    if (given === undefined) {
      const reach = 10 * Math.max(Math.abs(v), 1);
      return [v - reach, v + reach];
    }
    const [lo, hi] = [given[0], given[1]].map((e: NumericOrUnit): number => {
      const unit = layout.units[i];
      if (unit !== null && isUnitValue(e)) return unitToNumber(fn, e, unit, 'region');
      if (unit !== null || typeof e !== 'number') {
        throw new TypeError(`${fn}: the region of "${owners[i]}" must match its guess value`);
      }
      return e;
    });
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo > hi) {
      throw new RangeError(`${fn}: the region of "${owners[i]}" must be a finite interval`);
    }
    return [lo, hi];
  });
  const rng = createSeededRng(seed);
  return Array.from({ length: starts }, () =>
    intervals.map(([lo, hi]) => lo + (hi - lo) * rng.next())
  );
}

/** The caller's Jacobian on a solver vector, with its shape and entries checked. */
function jacobianInNumbers(
  fn: string,
  jacobian: NonNullable<SolveBlockDefinition['jacobian']>,
  layout: UnknownLayout,
  rows: number,
  parameters: SolveBlockParameters
): (x: number[]) => number[][] {
  const n = layout.length;
  return (x) => {
    const J: readonly (readonly number[])[] = jacobian(layout.unpack(x), parameters);
    if (!Array.isArray(J) || J.length !== rows || J.some((r) => r.length !== n)) {
      throw new RangeError(`${fn}: the Jacobian must be a ${rows} x ${n} matrix`);
    }
    if (J.some((r) => r.some((e: unknown) => typeof e !== 'number'))) {
      throw new TypeError(`${fn}: the Jacobian must hold numbers`);
    }
    return J.map((r) => [...r]);
  };
}

/** An objective in numbers: Units become numbers in the unit of the first value. */
function objectiveInNumbers(
  fn: string,
  spec: SolveBlockObjective,
  sign: 1 | -1,
  run: Run,
  constants: Readonly<Record<string, unknown>>,
  parameters: SolveBlockParameters
): {
  value: (x: number[]) => number;
  gradient?: (x: number[]) => number[];
  hessian?: (x: number[]) => number[][];
  unit: () => UnitInstance | null;
} {
  const { objective, gradient, hessian } = spec;
  let evaluate: SolveBlockFunction;
  if (typeof objective === 'string') {
    const code = compileExpr(objective);
    evaluate = (values) => code.evaluate({ ...constants, ...parameters, ...values });
  } else if (typeof objective === 'function') {
    evaluate = objective;
  } else {
    throw new TypeError(`${fn}: the objective must be text or a function`);
  }
  const { layout } = run;
  let unit: UnitInstance | null | undefined;
  const value = (x: number[]): number => {
    const entries = flattenEntries(evaluate(layout.unpack(x), parameters));
    const v = entries[0];
    if (entries.length !== 1 || (typeof v !== 'number' && !isUnitValue(v))) {
      throw new TypeError(`${fn}: the objective must be a real number or a Unit`);
    }
    if (unit === undefined) unit = isUnitValue(v) ? valuelessUnit(v) : null;
    if (unit !== null && isUnitValue(v)) return sign * unitToNumber(fn, v, unit, 'the objective');
    if (unit !== null || typeof v !== 'number') {
      throw new TypeError(`${fn}: the objective mixes numbers and Units`);
    }
    return sign * v;
  };
  const scale = (...by: number[]): NumericOrUnit =>
    by.reduce<NumericOrUnit>(
      (s, j) => {
        const u = layout.units[j];
        const step = u === null ? 1 : new Unit(1, offsetFreeUnit(u));
        if (typeof s === 'number' && typeof step === 'number') return s / step;
        const top = typeof s === 'number' ? new Unit(s) : s;
        const q = top.divide(typeof step === 'number' ? new Unit(step) : step);
        return isUnitValue(q) && q.hasBase('NONE') ? Number(q.value) : (q as NumericOrUnit);
      },
      derivedUnitScale(unit == null ? null : offsetFreeUnit(unit), null)
    );
  return {
    value,
    unit: () => unit ?? null,
    gradient:
      gradient &&
      ((x) => {
        const g = gradient(layout.unpack(x), parameters);
        if (g.length !== x.length) throw new RangeError(`${fn}: the gradient has a wrong length`);
        return g.map((e, j) => sign * convertToUnitScale(fn, e, scale(j), `gradient[${j}]`));
      }),
    hessian:
      hessian &&
      ((x) => {
        const H = hessian(layout.unpack(x), parameters);
        if (H.length !== x.length || H.some((r) => r.length !== x.length)) {
          throw new RangeError(`${fn}: the Hessian has a wrong shape`);
        }
        return H.map((row, i) =>
          row.map((e, j) => sign * convertToUnitScale(fn, e, scale(i, j), `hessian[${i}][${j}]`))
        );
      }),
  };
}
