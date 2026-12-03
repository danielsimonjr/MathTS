import { factory_compatBridge } from '@danielsimonjr/mathts-functions';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { BigNumber } from './bignumber.js';
import { CompatComplexBase } from './mathjs-complex-prototype.js';
import { mathjsFractionClass } from './mathjs-fraction-class.js';
import { createTyped } from './mathjs-linalg/typed.js';

type RandomSources = typeof factory_compatBridge.createCompatRandomSources;

/** Construct seeded RNG functions with the public MathJS argument conversions. */
export function createCompatRandomSources(
  config: Parameters<RandomSources>[0],
  on: Parameters<RandomSources>[1]
): ReturnType<RandomSources> {
  const typed = createTyped({
    BigNumber,
    Complex: CompatComplexBase,
    DenseMatrix,
    Fraction: mathjsFractionClass,
  }) as Parameters<RandomSources>[2];
  return factory_compatBridge.createCompatRandomSources(config, on, typed);
}
