/**
 * Regularized evolution (Real et al. 2019) as SymbolicRegression.jl runs it: one step is
 * a tournament, a mutation that is accepted or rejected, and the replacement of the
 * oldest tree.
 *
 * @packageDocumentation
 */

import type { SeededRng } from '@danielsimonjr/mathts-core';
import { scalarTupleParts, forEachScalar, type ScalarNode } from '@danielsimonjr/mathts-expression';
import type { EvaluatedIndividual } from './evaluated-individual.js';
import type { PluginHooks, PluginMember } from './evolution-plugins.js';
import { drawWeighted, type AbstractMutation } from './scalar-mutations.js';

/** A tree of the island with the cost that selection uses. */
export type EvolvedMember = EvaluatedIndividual & PluginMember;

/** A tree that is not scored yet. */
export interface Proposal {
  readonly node: ScalarNode;
  readonly parameters: Float64Array;
}

/** One island for the cycles of one generation. */
export interface RegularizedIsland {
  /** Oldest first. */
  readonly population: readonly EvaluatedIndividual[];
  readonly rng: SeededRng;
  readonly schedule: readonly AbstractMutation[];
  readonly hooks: readonly PluginHooks[];
  readonly cycles: number;
  readonly tournamentSize: number;
  readonly tournamentP: number;
  readonly crossoverProbability: number;
  readonly mutationAttempts: number;
  readonly skipMutationFailures: boolean;
  /** Complexity from which `addNode` and `insertNode` stop. */
  readonly maxSize: number;
  /** Names a leaf can have. */
  readonly featureCount: number;
  /** Largest number of evaluations. */
  readonly budget: number;
  costOf(individual: EvaluatedIndividual): number;
  /** Applies a mutation; `null` when it fails or the grammar rejects the tree. */
  mutate(
    mutation: AbstractMutation,
    parent: EvolvedMember,
    population: readonly EvolvedMember[],
    constantScale: number
  ): Proposal | null;
  crossover(left: EvolvedMember, right: EvolvedMember): Proposal | null;
  evaluate(proposal: Proposal): Promise<EvaluatedIndividual>;
}

/** What {@link evolveRegularized} did. */
export interface RegularizedOutcome {
  /** Oldest first. */
  readonly population: readonly EvolvedMember[];
  /** Every accepted tree in the order of its evaluation. */
  readonly accepted: readonly EvolvedMember[];
  readonly evaluations: number;
}

/**
 * Mutation weights for one parent: a mutation that cannot change it gets 0, and constants
 * are perturbed in proportion to their number, up to 8.
 */
export function conditionWeights(
  weights: number[],
  schedule: readonly AbstractMutation[],
  parent: PluginMember,
  maxSize: number,
  featureCount: number
): void {
  let constants = 0;
  let operators = 0;
  let multiArgument = 0;
  let features = 0;
  for (const tree of scalarTupleParts(parent.node) ?? [parent.node]) {
    forEachScalar(tree, (node) => {
      if (node.kind === 'number') constants += 1;
      else if (node.kind === 'symbol') features += 1;
      else operators += 1;
      if (node.kind === 'op' && node.args.length >= 2) multiArgument += 1;
    });
  }
  const full = parent.complexity >= maxSize;
  const factors: Readonly<Record<string, number>> = {
    // A tree of one constant has nothing else to change.
    mutateConstant: operators === 0 ? Math.min(1, constants) : Math.min(8, constants) / 8,
    mutateOperator: operators === 0 ? 0 : 1,
    simplifyConstants: operators === 0 ? 0 : 1,
    deleteNode: multiArgument === 0 ? 0 : 1,
    swapOperands: multiArgument === 0 ? 0 : 1,
    mutateFeature: features === 0 || featureCount < 2 ? 0 : 1,
    addNode: full ? 0 : 1,
    insertNode: full ? 0 : 1,
  };
  schedule.forEach(({ name }, i) => {
    if (Object.hasOwn(factors, name)) weights[i]! *= factors[name]!;
  });
}

const productOf = (hooks: readonly PluginHooks[], value: (hook: PluginHooks) => number): number =>
  hooks.reduce((product, hook) => product * value(hook), 1);

/** Rank 0 wins with probability `p`, rank `r` with `p (1 - p)^r`, over `count` ranks. */
function drawRank(count: number, p: number, rng: SeededRng): number {
  let u = rng.next() * (1 - (1 - p) ** count);
  for (let rank = 0; rank < count - 1; rank += 1) {
    const share = p * (1 - p) ** rank;
    if (u < share) return rank;
    u -= share;
  }
  return count - 1;
}

/** `size` different positions of `count`. */
function samplePositions(count: number, size: number, rng: SeededRng): number[] {
  const positions = Array.from({ length: count }, (_, i) => i);
  for (let i = 0; i < size; i += 1) {
    const j = i + rng.nextInt(count - i);
    [positions[i], positions[j]] = [positions[j]!, positions[i]!];
  }
  return positions.slice(0, size);
}

/** Runs the cycles of one generation on one island. */
export async function evolveRegularized(island: RegularizedIsland): Promise<RegularizedOutcome> {
  const { rng, hooks, schedule, tournamentSize, budget } = island;
  const withCost = (individual: EvaluatedIndividual): EvolvedMember => ({
    ...individual,
    cost: island.costOf(individual),
  });
  const population = island.population.map(withCost);
  const accepted: EvolvedMember[] = [];
  let evaluations = 0;

  const evaluate = async (proposal: Proposal): Promise<EvolvedMember> => {
    evaluations += 1;
    return withCost(await island.evaluate(proposal));
  };
  const replaceOldest = (member: EvolvedMember): void => {
    population.shift();
    population.push(member);
  };
  const tournament = (): EvolvedMember => {
    const size = Math.min(tournamentSize, population.length);
    const contestants = samplePositions(population.length, size, rng)
      .map((i) => {
        const member = population[i]!;
        const factor = productOf(hooks, (h) => h.tournamentCostMultiplier?.(member) ?? 1);
        const key = member.cost === 0 ? 0 : member.cost * factor;
        return { member, key: Number.isNaN(key) ? Infinity : key };
      })
      .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    return contestants[drawRank(size, island.tournamentP, rng)]!.member;
  };

  const baseStep = async (
    parent: EvolvedMember
  ): Promise<{ readonly member: EvolvedMember; readonly accepted: boolean }> => {
    const failed = { member: parent, accepted: false };
    if (evaluations >= budget) return failed;
    const weights = schedule.map(({ weight }) => weight);
    conditionWeights(weights, schedule, parent, island.maxSize, island.featureCount);
    for (const hook of hooks) hook.conditionMutationWeights?.(weights, parent);
    if (!weights.some((weight) => weight > 0)) return failed;
    const index = drawWeighted(weights, rng);
    const mutation = schedule[index]!;
    const scale = productOf(hooks, (h) => h.constantScale?.() ?? 1);
    let proposal: Proposal | null = null;
    for (let i = 0; i < island.mutationAttempts && proposal === null; i += 1) {
      proposal = island.mutate(mutation, parent, population, scale);
    }
    const report = (child: EvolvedMember | undefined, isAccepted: boolean): void => {
      for (const hook of hooks) {
        hook.onMutationEnd?.({
          mutation: index,
          accepted: isAccepted,
          parent,
          ...(child === undefined ? {} : { child }),
        });
      }
    };
    if (proposal === null) {
      report(undefined, false);
      return failed;
    }
    // A mutation that changes nothing (`identity`) needs no evaluation.
    const unchanged = proposal.node === parent.node && proposal.parameters === parent.parameters;
    const child = unchanged ? parent : await evaluate(proposal);
    const probability = mutation.alwaysAccepted
      ? 1
      : productOf(hooks, (h) => h.acceptanceMultiplier?.(parent, child) ?? 1);
    // A cost that is not finite is never accepted, whatever a plugin says.
    const isAccepted = Number.isFinite(child.cost) && !(probability < rng.next());
    report(child, isAccepted);
    if (!isAccepted) return failed;
    accepted.push(child);
    return { member: child, accepted: true };
  };
  // The first plugin is the outermost wrapper.
  const step = hooks.reduceRight(
    (inner, hook) => hook.wrapMutationStep?.(inner) ?? inner,
    baseStep
  );

  const stepsPerCycle = Math.ceil(population.length / tournamentSize);
  for (let cycle = 0; cycle < island.cycles && evaluations < budget; cycle += 1) {
    for (const hook of hooks) hook.onCycleStart?.(cycle, island.cycles);
    for (let i = 0; i < stepsPerCycle && evaluations < budget; i += 1) {
      const parent = tournament();
      if (island.crossoverProbability > 0 && rng.next() < island.crossoverProbability) {
        const mate = tournament();
        for (const [left, right] of [
          [parent, mate],
          [mate, parent],
        ] as const) {
          let proposal: Proposal | null = null;
          for (let a = 0; a < island.mutationAttempts && proposal === null; a += 1) {
            proposal = island.crossover(left, right);
          }
          if (proposal === null || evaluations >= budget) {
            if (!island.skipMutationFailures) replaceOldest(left);
            continue;
          }
          const child = await evaluate(proposal);
          accepted.push(child);
          replaceOldest(child);
        }
        continue;
      }
      const result = await step(parent);
      if (result.accepted || !island.skipMutationFailures) replaceOldest(result.member);
    }
    for (const hook of hooks) hook.onCycleEnd?.(population);
  }
  return { population, accepted, evaluations };
}
