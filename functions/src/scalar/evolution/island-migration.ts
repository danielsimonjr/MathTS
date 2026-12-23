/**
 * Migration of trees from the hall of fame and from the user's seeds into an island.
 *
 * @packageDocumentation
 */

import type { SeededRng } from '@danielsimonjr/mathts-core';
import type { EvaluatedIndividual } from './evaluated-individual.js';

/** A Poisson draw with mean `mean` (Knuth's product method; the means here are small). */
export function poissonDraw(mean: number, rng: SeededRng): number {
  const limit = Math.exp(-mean);
  let count = 0;
  for (let product = rng.next(); product > limit; product *= rng.next()) count += 1;
  return count;
}

/**
 * Replaces about `fraction` of `population` by copies of random `donors`. The number of
 * replacements has a Poisson distribution, as in PySR. A tree that the population holds
 * already is not added again.
 *
 * The result has the trees that stayed, in their order, and then the new ones. So a
 * population in order of age stays in order.
 */
export function migrateInto(
  population: readonly EvaluatedIndividual[],
  donors: readonly EvaluatedIndividual[],
  fraction: number,
  rng: SeededRng
): EvaluatedIndividual[] {
  const count = Math.min(
    poissonDraw(fraction * population.length, rng),
    donors.length,
    population.length
  );
  const held = new Set(population.map(({ key }) => key));
  const removed = new Set<number>();
  const incoming: EvaluatedIndividual[] = [];
  for (let i = 0; i < count; i += 1) {
    const location = rng.nextInt(population.length);
    const migrant = donors[rng.nextInt(donors.length)]!;
    if (removed.has(location) || held.has(migrant.key)) continue;
    held.add(migrant.key);
    removed.add(location);
    incoming.push({ ...migrant, parameters: Float64Array.from(migrant.parameters) });
  }
  return [...population.filter((_, i) => !removed.has(i)), ...incoming];
}
