/**
 * Typed Probability & Combinatorics Functions
 *
 * Promotes genuinely-missing exports from the activated `probability/` layer that
 * are not already surfaced by `typed/distributions.ts` (PDF/PMF/CDF/entropy) or
 * `typed/special/` (erf, beta, bessel, …).
 *
 * After dedup audit (2026-05-24):
 *
 * | mathjs name        | Promote? | Existing surface (if any)                      | Rationale                                        |
 * | ------------------ | -------- | ---------------------------------------------- | ------------------------------------------------ |
 * | bernoulli          | YES      | —                                              | genuinely missing (bernoulliPMF ≠ Bernoulli number) |
 * | combinations       | YES      | —                                              | genuinely missing                                |
 * | combinationsWithRep| YES      | —                                              | genuinely missing                                |
 * | factorial          | SKIP     | factories/index.ts (tier 7) exports `factorial`| already in active factory surface                |
 * | gamma              | SKIP     | factories/index.ts (tier 6) exports `gamma`    | needs Complex/BigNumber factory deps; in scope   |
 * | kldivergence       | SKIP     | factories/index.ts (tier 13)                   | needs matrix/sum/divide factory wiring           |
 * | lgamma             | SKIP     | factories/index.ts (tier 1)                    | needs WASM bridge + Complex; already wired       |
 * | multinomial        | YES      | —                                              | genuinely missing; clean number[] → number impl  |
 * | permutations       | YES      | —                                              | genuinely missing                                |
 * | pickRandom         | YES      | —                                              | genuinely missing                                |
 * | random             | YES      | —                                              | genuinely missing (scalar seeded-RNG)            |
 * | randomInt          | YES      | —                                              | genuinely missing                                |
 *
 * 8 of 12 promoted; 4 skipped (already in the active factory surface under the
 * same name with richer type coverage than can be achieved in a clean typed/
 * reimplementation).
 *
 * @packageDocumentation
 */

export {
  bernoulli,
  combinations,
  combinationsWithRep,
  multinomial,
  permutations,
} from '../counting/counts.js';
export {
  seedProbabilityRng,
  random,
  randomInt,
  pickRandom,
  type PickRandomOptions,
} from '../random-variables/random.js';
export { typedProbability } from '../random-variables/collection.js';
