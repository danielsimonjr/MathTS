/**
 * Options that control how a scalar search breeds, accepts and migrates trees.
 *
 * @packageDocumentation
 */

import type { ScalarGrammar } from '@danielsimonjr/mathts-expression';
import type { ScalarGenotype } from '../expression-specs/abstract-expression-spec.js';
import { MUTATE_CONSTANT_NEGATE_PROBABILITY } from '../scalar-mutate.js';
import {
  AbstractPlugin,
  AdaptiveMutationWeightsPlugin,
  AdaptiveParsimonyPlugin,
  SimulatedAnnealingPlugin,
} from './evolution-plugins.js';
import {
  mutationSchedule,
  type AbstractMutation,
  type MutationWeights,
} from './scalar-mutations.js';

/**
 * Evolution options of `searchScalars`. Without any of them the search and its random
 * stream are the same as before the options existed.
 */
export interface ScalarEvolutionOptions {
  /**
   * Weights of the built-in mutations; a mutation that is not listed keeps its default
   * (`weight_*` in PySR). `identity` is PySR's `do_nothing`, `simplifyConstants` its
   * `simplify`. `optimize` and `backsolve` have no weight by default.
   */
  readonly mutationWeights?: MutationWeights;
  /**
   * More mutations. One with the name of a default mutation replaces it. They run on the
   * caller thread.
   */
  readonly mutations?: readonly AbstractMutation[];
  /** The complete list of mutations instead of the built-in ones. */
  readonly defaultMutations?: readonly AbstractMutation[];
  /** Chance that a changed constant changes sign. Default 0.00743. */
  readonly mutateConstantNegateProbability?: number;
  /** Tries of a mutation before it counts as failed. Default 10. */
  readonly mutationAttempts?: number;
  /**
   * What happens after a failed (or rejected) mutation: `false` puts a copy of the parent
   * in the population, `true` puts nothing. Default `false`, and `true` for
   * `evolution: 'regularized'`.
   */
  readonly skipMutationFailures?: boolean;
  /** Migrants come from the best `topn` trees of an island. Default 12. */
  readonly topn?: number;
  /**
   * After every generation, also replace trees of each island by trees of the Pareto
   * front. Default: off, and on for `evolution: 'regularized'` or when
   * `fractionReplacedHof` is set.
   */
  readonly hofMigration?: boolean;
  /** Expected share of an island that the front replaces per generation. Default 0.0614. */
  readonly fractionReplacedHof?: number;
  /**
   * Expected share of an island that `seeds` replace per generation. Default 0, and 0.001
   * for `evolution: 'regularized'` with `seeds`.
   */
  readonly fractionReplacedGuesses?: number;
  /** Factor on the annealing temperature after each generation. Default 0.995. */
  readonly annealingDecay?: number;
  /**
   * `'truncation'` (default) breeds `populationSize` offspring per cycle and keeps the
   * best distinct trees of parents and offspring.
   *
   * `'regularized'` is the evolution of PySR: a tournament picks a parent, its mutation is
   * accepted or rejected, and an accepted child replaces the oldest tree of the island.
   * One cycle is `ceil(populationSize / tournamentSize)` such steps, and
   * `cyclesPerGeneration` is then `tournamentSize` by default. After the cycles, constants
   * are merged and refitted. Its default plugins are {@link AdaptiveParsimonyPlugin}
   * (unless `adaptiveParsimony` is `false`), {@link SimulatedAnnealingPlugin} with
   * `alpha = initialTemperature` (unless `annealing` is `false`) and
   * {@link AdaptiveMutationWeightsPlugin}. It is the default when `plugins` or
   * `defaultPlugins` is set.
   */
  readonly evolution?: 'truncation' | 'regularized';
  /** More plugins. One with the name of a default plugin replaces it. */
  readonly plugins?: readonly AbstractPlugin[];
  /** The complete list of plugins instead of the default ones. */
  readonly defaultPlugins?: readonly AbstractPlugin[];
}

/** {@link ScalarEvolutionOptions} with every default filled in. */
export interface EvolutionSettings {
  readonly regularized: boolean;
  readonly schedule: readonly AbstractMutation[];
  readonly plugins: readonly AbstractPlugin[];
  readonly negateProbability: number;
  readonly mutationAttempts: number;
  readonly skipMutationFailures: boolean;
  readonly topn: number;
  /** 0 without hall-of-fame migration. */
  readonly fractionReplacedHof: number;
  readonly fractionReplacedGuesses: number;
  readonly annealingDecay: number;
}

/** The other search options that the evolution settings depend on. */
interface EvolutionSearchOptions extends ScalarEvolutionOptions {
  readonly grammar: ScalarGrammar;
  readonly annealing?: boolean;
  readonly initialTemperature?: number;
  readonly adaptiveParsimony?: boolean;
  readonly adaptiveParsimonyScaling?: number;
  readonly seeds?: readonly unknown[];
}

function numberOption(
  name: string,
  value: number,
  valid: (value: number) => boolean,
  range: string
): number {
  if (typeof value !== 'number') {
    throw new TypeError(`searchScalars: ${name} must be a number, got ${typeof value}`);
  }
  if (!valid(value)) throw new RangeError(`searchScalars: ${name} must be ${range}, got ${value}`);
  return value;
}

const isShare = (value: number): boolean => value >= 0 && value <= 1;
const isCount = (value: number): boolean => Number.isInteger(value) && value >= 1;

function assertBoolean(name: string, value: unknown): void {
  if (value !== undefined && typeof value !== 'boolean') {
    throw new TypeError(`searchScalars: ${name} must be a boolean, got ${typeof value}`);
  }
}

/** Checks the evolution options of a search and fills in the defaults. */
export function resolveEvolution(
  options: EvolutionSearchOptions,
  genotype: ScalarGenotype,
  isPlainTree: boolean
): EvolutionSettings {
  const { evolution, plugins, defaultPlugins, hofMigration, seeds } = options;
  if (evolution !== undefined && evolution !== 'truncation' && evolution !== 'regularized') {
    throw new RangeError(
      `searchScalars: evolution must be 'truncation' or 'regularized', got ${String(evolution)}`
    );
  }
  assertBoolean('skipMutationFailures', options.skipMutationFailures);
  assertBoolean('hofMigration', hofMigration);
  const hasPlugins = plugins !== undefined || defaultPlugins !== undefined;
  if (evolution === 'truncation' && hasPlugins) {
    throw new RangeError("searchScalars: plugins need evolution: 'regularized'");
  }
  const regularized = evolution === 'regularized' || hasPlugins;
  if (hofMigration === false && options.fractionReplacedHof !== undefined) {
    throw new RangeError('searchScalars: fractionReplacedHof needs hofMigration');
  }
  const withHof = hofMigration ?? (regularized || options.fractionReplacedHof !== undefined);
  const hasSeeds = seeds !== undefined && seeds.length > 0;
  if (!hasSeeds && (options.fractionReplacedGuesses ?? 0) > 0) {
    throw new RangeError('searchScalars: fractionReplacedGuesses needs seeds');
  }
  const allPlugins = regularized ? pluginList(options) : [];
  const schedule = mutationSchedule(
    options.mutationWeights,
    options.defaultMutations,
    [...allPlugins.flatMap((plugin) => plugin.mutations), ...(options.mutations ?? [])],
    genotype.mutations
  );
  assertBacksolve(schedule, options.grammar, isPlainTree);
  return {
    regularized,
    schedule,
    plugins: allPlugins,
    negateProbability: numberOption(
      'mutateConstantNegateProbability',
      options.mutateConstantNegateProbability ?? MUTATE_CONSTANT_NEGATE_PROBABILITY,
      isShare,
      'in [0, 1]'
    ),
    mutationAttempts: numberOption(
      'mutationAttempts',
      options.mutationAttempts ?? 10,
      isCount,
      'an integer >= 1'
    ),
    skipMutationFailures: options.skipMutationFailures ?? regularized,
    topn: numberOption('topn', options.topn ?? 12, isCount, 'an integer >= 1'),
    fractionReplacedHof: withHof
      ? numberOption(
          'fractionReplacedHof',
          options.fractionReplacedHof ?? 0.0614,
          isShare,
          'in [0, 1]'
        )
      : 0,
    fractionReplacedGuesses: numberOption(
      'fractionReplacedGuesses',
      options.fractionReplacedGuesses ?? (regularized && hasSeeds ? 0.001 : 0),
      isShare,
      'in [0, 1]'
    ),
    annealingDecay: numberOption(
      'annealingDecay',
      options.annealingDecay ?? 0.995,
      (value) => value > 0 && value <= 1,
      'in (0, 1]'
    ),
  };
}

function pluginList(options: EvolutionSearchOptions): readonly AbstractPlugin[] {
  const { annealing, adaptiveParsimony, defaultPlugins, plugins = [] } = options;
  if (options.annealingDecay !== undefined) {
    throw new RangeError(
      "searchScalars: annealingDecay has no effect with evolution: 'regularized', where the temperature falls within each generation"
    );
  }
  if (
    defaultPlugins !== undefined &&
    [
      annealing,
      adaptiveParsimony,
      options.initialTemperature,
      options.adaptiveParsimonyScaling,
    ].some((value) => value !== undefined)
  ) {
    throw new RangeError(
      'searchScalars: configure annealing and adaptive parsimony in defaultPlugins when it is set'
    );
  }
  const alpha = options.initialTemperature ?? 3.17;
  if (annealing !== false && !(alpha > 0)) {
    throw new RangeError(
      `searchScalars: initialTemperature must be > 0 with evolution: 'regularized', got ${alpha}`
    );
  }
  const defaults: readonly AbstractPlugin[] = defaultPlugins ?? [
    ...(adaptiveParsimony === false
      ? []
      : [new AdaptiveParsimonyPlugin({ scaling: options.adaptiveParsimonyScaling })]),
    ...(annealing === false ? [] : [new SimulatedAnnealingPlugin({ alpha })]),
    new AdaptiveMutationWeightsPlugin(),
  ];
  const byName = new Map<string, AbstractPlugin>();
  for (const plugin of [...defaults, ...plugins]) {
    if (!(plugin instanceof AbstractPlugin)) {
      throw new TypeError('searchScalars: every plugin must be an AbstractPlugin');
    }
    byName.set(plugin.name, plugin);
  }
  return [...byName.values()];
}

function assertBacksolve(
  schedule: readonly AbstractMutation[],
  grammar: ScalarGrammar,
  isPlainTree: boolean
): void {
  if (!schedule.some(({ name, weight }) => name === 'backsolve' && weight > 0)) return;
  if (!grammar.binary.includes('+') || !grammar.binary.includes('*')) {
    throw new RangeError("searchScalars: the backsolve mutation needs '+' and '*' in the grammar");
  }
  if (!isPlainTree) {
    throw new RangeError('searchScalars: the backsolve mutation does not work with expressionSpec');
  }
}
