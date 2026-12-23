/**
 * Plugins that change how a search evolves (PySR `plugins`).
 *
 * @packageDocumentation
 */

import type { ScalarNode } from '@danielsimonjr/mathts-expression';
import type { SeededRng } from '@danielsimonjr/mathts-core';
import type { AbstractMutation } from './scalar-mutations.js';

/** One tree of a population as a plugin sees it. */
export interface PluginMember {
  readonly node: ScalarNode;
  readonly complexity: number;
  readonly loss: number;
  /**
   * Loss that selection uses: the loss plus the constant parsimony, divided by the loss
   * of the best constant (at least 0.01), so it does not depend on the scale of the data.
   */
  readonly cost: number;
}

/** What an island tells its plugins when it starts. */
export interface PluginIslandContext {
  readonly island: number;
  /** The mutations of the search, in draw order. */
  readonly mutations: readonly AbstractMutation[];
  /** Raw size limit of the grammar. */
  readonly maxSize: number;
  /** Identity of the running search. Key a `WeakMap` with it for state that islands share. */
  readonly search: object;
  readonly rng: SeededRng;
}

/** Result of one mutation. */
export interface MutationEvent {
  /** Position in {@link PluginIslandContext.mutations}. */
  readonly mutation: number;
  readonly accepted: boolean;
  readonly parent: PluginMember;
  /** The scored child; absent when the mutation gave no valid tree. */
  readonly child?: PluginMember;
}

/** One mutation step from a parent. */
export type MutationStep<M extends PluginMember = PluginMember> = (
  parent: M
) => Promise<{ readonly member: M; readonly accepted: boolean }>;

/**
 * What a plugin does on one island. Every hook is optional. Hooks of several plugins run
 * in the order of the plugins; multipliers are multiplied.
 */
export interface PluginHooks {
  /** Before cycle `cycle` (0-based) of `cycles` in a generation. */
  onCycleStart?(cycle: number, cycles: number): void;
  /** After a cycle, with the whole population. */
  onCycleEnd?(population: readonly PluginMember[]): void;
  /** After every mutation, accepted or not. */
  onMutationEnd?(event: MutationEvent): void;
  /** Factor on the cost of a tree in a tournament. */
  tournamentCostMultiplier?(member: PluginMember): number;
  /** Factor on the probability that a mutation is accepted; the product starts at 1. */
  acceptanceMultiplier?(parent: PluginMember, child: PluginMember): number;
  /** Changes the weights of the mutations for `parent`, in draw order. */
  conditionMutationWeights?(weights: number[], parent: PluginMember): void;
  /** Factor on the size of a constant perturbation. */
  constantScale?(): number;
  /** Runs the step in another way, for example several times. */
  wrapMutationStep?<M extends PluginMember>(step: MutationStep<M>): MutationStep<M>;
  /** State for a checkpoint, as plain JSON data. */
  serialize?(): unknown;
  /** Takes the state of {@link serialize} back. */
  restore?(state: unknown): void;
}

/** What the plugins see after a generation and at the end of a search. */
export interface PluginSearchEvent {
  /** Identity of the search, as in {@link PluginIslandContext.search}. */
  readonly search: object;
  readonly generation: number;
  readonly evaluations: number;
  /** Population of each island. */
  readonly populations: readonly (readonly PluginMember[])[];
  /** Best tree per complexity. */
  readonly hallOfFame: readonly PluginMember[];
}

/**
 * Base class of the plugins for `searchScalars` and `SymbolicRegressor`. A plugin needs
 * the regularized evolution (`evolution: 'regularized'`), where a mutation is accepted or
 * rejected; a search with plugins uses it by default.
 *
 * Keep state in the object that `createHooks` returns, not in the plugin: one plugin can
 * serve several islands and several searches at the same time.
 *
 * @example
 * ```ts
 * import { AbstractPlugin, type PluginHooks } from '@danielsimonjr/mathts-functions';
 * class PreferSmall extends AbstractPlugin {
 *   readonly name = 'prefer-small';
 *   override createHooks(): PluginHooks {
 *     return { acceptanceMultiplier: (parent, child) => (child.complexity > parent.complexity ? 0.5 : 1) };
 *   }
 * }
 * new PreferSmall().name; // 'prefer-small'
 * ```
 */
export abstract class AbstractPlugin {
  /** Identifies the plugin. A plugin replaces a default plugin of the same name. */
  abstract readonly name: string;
  /** Mutations that the plugin adds to the search. */
  readonly mutations: readonly AbstractMutation[] = [];

  /** The hooks for one island. */
  createHooks(_context: PluginIslandContext): PluginHooks {
    return {};
  }

  /** After every generation, before the migration. */
  onGenerationEnd(_event: PluginSearchEvent): void {}
  /** When the search returns its result. */
  onSearchEnd(_event: PluginSearchEvent): void {}
}

function assertRange(
  plugin: string,
  name: string,
  value: number,
  ok: (value: number) => boolean,
  range: string
): void {
  if (typeof value !== 'number') {
    throw new TypeError(`${plugin}: ${name} must be a number, got ${typeof value}`);
  }
  if (!ok(value)) throw new RangeError(`${plugin}: ${name} must be ${range}, got ${value}`);
}

const between =
  (low: number, high: number) =>
  (value: number): boolean =>
    value >= low && value <= high;
const count = (value: number): boolean => Number.isInteger(value) && value >= 1;

/**
 * Accepts a worse tree with probability `exp(-(after - before) / (temperature * alpha))`.
 * The temperature falls from 1 to 0 over the cycles of each generation, and constant
 * perturbations shrink with it.
 */
export class SimulatedAnnealingPlugin extends AbstractPlugin {
  readonly name = 'simulated-annealing';
  /** Cost difference that is accepted with probability 1/e at temperature 1. */
  readonly alpha: number;

  constructor(options: { readonly alpha?: number } = {}) {
    super();
    this.alpha = options.alpha ?? 0.1;
    assertRange(
      'SimulatedAnnealingPlugin',
      'alpha',
      this.alpha,
      (a) => a > 0 && a < Infinity,
      'finite and > 0'
    );
  }

  override createHooks(): PluginHooks {
    const { alpha } = this;
    let temperature = 1;
    return {
      onCycleStart(cycle, cycles) {
        temperature = cycles <= 1 ? 1 : 1 - cycle / (cycles - 1);
      },
      acceptanceMultiplier: (parent, child) =>
        Math.exp(-(child.cost - parent.cost) / (temperature * alpha)),
      constantScale: () => temperature,
    };
  }
}

/**
 * Raises the weight of the mutations that improve trees and lowers the others. The
 * multiplier of a mutation follows its success rate relative to the mean rate; the mean
 * multiplier stays 1. `simplifyConstants` and `identity` are not counted.
 */
export class AdaptiveMutationWeightsPlugin extends AbstractPlugin {
  readonly name = 'adaptive-mutation-weights';
  readonly smoothing: number;
  readonly floor: number;
  readonly reward: 'cost' | 'loss';
  readonly adaptationStrength: number;

  constructor(
    options: {
      /** Share of the new rate in the moving average. Default 0.02. */
      readonly smoothing?: number;
      /** Smallest multiplier target; the largest is its inverse. Default 0.05. */
      readonly floor?: number;
      /** What must fall for a success. Default `'cost'`. */
      readonly reward?: 'cost' | 'loss';
      /** Exponent of the multiplier; 0 switches the plugin off. Default 0.5. */
      readonly adaptationStrength?: number;
    } = {}
  ) {
    super();
    const { smoothing = 0.02, floor = 0.05, reward = 'cost', adaptationStrength = 0.5 } = options;
    const label = 'AdaptiveMutationWeightsPlugin';
    assertRange(label, 'smoothing', smoothing, between(0, 1), 'in [0, 1]');
    assertRange(label, 'floor', floor, (f) => f > 0 && f <= 1, 'in (0, 1]');
    assertRange(label, 'adaptationStrength', adaptationStrength, between(0, 1), 'in [0, 1]');
    if (reward !== 'cost' && reward !== 'loss') {
      throw new RangeError(`${label}: reward must be 'cost' or 'loss', got '${String(reward)}'`);
    }
    this.smoothing = smoothing;
    this.floor = floor;
    this.reward = reward;
    this.adaptationStrength = adaptationStrength;
  }

  override createHooks({ mutations }: PluginIslandContext): PluginHooks {
    const { smoothing, floor, reward, adaptationStrength } = this;
    const active = mutations.map(({ name }) => name !== 'simplifyConstants' && name !== 'identity');
    const counted = active.filter(Boolean).length;
    let attempts = mutations.map(() => 0);
    let successes = mutations.map(() => 0);
    let multipliers = mutations.map(() => 1);
    const total = (values: readonly number[]): number =>
      values.reduce((sum, value, i) => (active[i] ? sum + value : sum), 0);
    return {
      onMutationEnd({ mutation: i, accepted, parent, child }) {
        if (!active[i]) return;
        attempts[i]! += 1;
        if (accepted && child !== undefined && child[reward] < parent[reward]) successes[i]! += 1;
        const mean = (total(successes) + counted) / (total(attempts) + 2 * counted);
        const rate = (successes[i]! + 1) / (attempts[i]! + 2);
        const target = Math.min(Math.max(rate / mean, floor), 1 / floor);
        multipliers[i] = (1 - smoothing) * multipliers[i]! + smoothing * target;
        const scale = total(multipliers) / counted;
        multipliers = multipliers.map((value, k) => (active[k] ? value / scale : value));
      },
      conditionMutationWeights(weights) {
        if (adaptationStrength === 0) return;
        multipliers.forEach((value, i) => (weights[i]! *= value ** adaptationStrength));
      },
      serialize: () => ({ attempts, successes, multipliers }),
      restore(state) {
        const saved = state as Record<'attempts' | 'successes' | 'multipliers', number[]>;
        for (const values of [saved?.attempts, saved?.successes, saved?.multipliers]) {
          if (!Array.isArray(values) || values.length !== mutations.length) {
            throw new RangeError(
              'AdaptiveMutationWeightsPlugin: checkpoint state does not match the mutations'
            );
          }
        }
        attempts = saved.attempts.slice();
        successes = saved.successes.slice();
        multipliers = saved.multipliers.slice();
      },
    };
  }
}

/**
 * Repeats a rejected mutation from the same parent, and sometimes mutates an accepted
 * child again at once.
 */
export class MutationBurstPlugin extends AbstractPlugin {
  readonly name = 'mutation-burst';
  readonly retryAttempts: number;
  readonly compoundProbability: number;
  readonly compoundMaxSteps: number;

  constructor(
    options: {
      /** Largest number of tries for one parent. Default 4. */
      readonly retryAttempts?: number;
      /** Chance of another mutation after an accepted one. Default 0.25. */
      readonly compoundProbability?: number;
      /** Largest number of accepted mutations in one step. Default 2. */
      readonly compoundMaxSteps?: number;
    } = {}
  ) {
    super();
    this.retryAttempts = options.retryAttempts ?? 4;
    this.compoundProbability = options.compoundProbability ?? 0.25;
    this.compoundMaxSteps = options.compoundMaxSteps ?? 2;
    const label = 'MutationBurstPlugin';
    assertRange(label, 'retryAttempts', this.retryAttempts, count, 'an integer >= 1');
    assertRange(label, 'compoundProbability', this.compoundProbability, between(0, 1), 'in [0, 1]');
    assertRange(label, 'compoundMaxSteps', this.compoundMaxSteps, count, 'an integer >= 1');
  }

  override createHooks({ rng }: PluginIslandContext): PluginHooks {
    const { retryAttempts, compoundProbability, compoundMaxSteps } = this;
    return {
      wrapMutationStep: (step) => async (parent) => {
        let result = await step(parent);
        for (let attempt = 1; attempt < retryAttempts && !result.accepted; attempt += 1) {
          result = await step(parent);
        }
        if (!result.accepted) return result;
        for (let steps = 1; steps < compoundMaxSteps; steps += 1) {
          if (!(rng.next() < compoundProbability)) break;
          const next = await step(result.member);
          if (!next.accepted) break;
          result = next;
        }
        return result;
      },
    };
  }
}

/** Evaluations after which old complexities start to lose weight. */
const PARSIMONY_WINDOW = 100_000;

/**
 * Counts how often each complexity occurs, and works against the frequent ones: their
 * cost grows by `exp(scaling * frequency)` in a tournament, and a mutation is accepted
 * with a probability in proportion to `frequency(parent) / frequency(child)`.
 */
export class AdaptiveParsimonyPlugin extends AbstractPlugin {
  readonly name = 'adaptive-parsimony';
  readonly scaling: number;
  readonly tournament: boolean;
  readonly mutationAcceptance: boolean;
  /** One table per search; all islands of a search share it. */
  private readonly tables = new WeakMap<object, FrequencyTable>();

  constructor(
    options: {
      /** Strength of the tournament factor. Default 1040. */
      readonly scaling?: number;
      readonly tournament?: boolean;
      readonly mutationAcceptance?: boolean;
    } = {}
  ) {
    super();
    this.scaling = options.scaling ?? 1040;
    this.tournament = options.tournament ?? true;
    this.mutationAcceptance = options.mutationAcceptance ?? true;
    assertRange(
      'AdaptiveParsimonyPlugin',
      'scaling',
      this.scaling,
      (s) => s >= 0 && s < Infinity,
      'finite and >= 0'
    );
  }

  override onGenerationEnd({ search, populations }: PluginSearchEvent): void {
    this.tables.get(search)?.record(populations.flat().map(({ complexity }) => complexity));
  }

  override createHooks({ search, maxSize }: PluginIslandContext): PluginHooks {
    const table = this.tables.get(search) ?? new FrequencyTable(Math.max(1, Math.floor(maxSize)));
    this.tables.set(search, table);
    const { scaling } = this;
    return {
      ...(this.tournament && {
        tournamentCostMultiplier: ({ complexity }: PluginMember) =>
          Math.exp(scaling * table.share(complexity, 0)),
      }),
      ...(this.mutationAcceptance && {
        acceptanceMultiplier: (parent: PluginMember, child: PluginMember) =>
          table.share(parent.complexity, 1e-6) / table.share(child.complexity, 1e-6),
      }),
      serialize: () => ({ counts: table.counts }),
      restore: (state) => table.restore((state as { counts?: unknown } | null)?.counts),
    };
  }
}

/** How often each complexity from 1 to the limit occurred; every count starts at 1. */
class FrequencyTable {
  counts: number[];
  private total: number;

  constructor(maxSize: number) {
    this.counts = new Array<number>(maxSize).fill(1);
    this.total = maxSize;
  }

  /** The share of `size`, or `outside` when it is not in the counted range. */
  share(size: number, outside: number): number {
    const count = this.counts[Math.round(size) - 1];
    return count === undefined ? outside : count / this.total;
  }

  record(sizes: readonly number[]): void {
    for (const size of sizes) {
      const index = Math.round(size) - 1;
      if (index >= 0 && index < this.counts.length) this.counts[index]! += 1;
    }
    this.shrink();
    this.total = this.counts.reduce((a, b) => a + b, 0);
  }

  restore(counts: unknown): void {
    if (
      !Array.isArray(counts) ||
      counts.length !== this.counts.length ||
      !counts.every((value) => typeof value === 'number' && value > 0 && value < Infinity)
    ) {
      throw new RangeError('AdaptiveParsimonyPlugin: checkpoint state does not match maxSize');
    }
    this.counts = (counts as number[]).slice();
    this.total = this.counts.reduce((a, b) => a + b, 0);
  }

  /** Lowers the counts above 1 by equal steps until the sum is the window. */
  private shrink(): void {
    const { counts } = this;
    let excess = counts.reduce((a, b) => a + b, 0) - PARSIMONY_WINDOW;
    for (let round = 0; round < 1000 && excess > 0; round += 1) {
      const high = counts.filter((value) => value > 1);
      if (high.length === 0) return;
      const step = Math.min(excess / high.length, Math.min(...high) - 1);
      counts.forEach((value, i) => {
        if (value > 1) counts[i] = value - step;
      });
      excess -= step * high.length;
      if (step * high.length < 1e-6) return;
    }
  }
}
