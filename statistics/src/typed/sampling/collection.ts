import {
  bernoulli,
  combinations,
  combinationsWithRep,
  multinomial,
  permutations,
} from '../../combinatorics/counts.js';
import { random, randomInt, pickRandom } from './random.js';

// =============================================================================
// Named Export Collection
// =============================================================================

/**
 * All typed probability & combinatorics functions promoted by Slice 4.6.
 * (Seeded-RNG state is shared; call `seedProbabilityRng` to reset.)
 */
export const typedProbability = {
  bernoulli,
  combinations,
  combinationsWithRep,
  multinomial,
  permutations,
  random,
  randomInt,
  pickRandom,
};
