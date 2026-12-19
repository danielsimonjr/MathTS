import {
  arithmeticFactories,
  factoryScope,
  add,
  divide,
  multiply,
  compare,
  smaller,
  smallerEq,
  larger,
  sum,
  createDotDivide,
} from '@danielsimonjr/mathts-arithmetic/internal';
import { createIsNumeric, createIsInteger } from '@danielsimonjr/mathts-core/factory-substrate';
import { createMap } from './matrix-functions/iteration/map.js';
import { createPartitionSelect } from './matrix-functions/iteration/partitionSelect.js';
import { createMedian } from './statistics/reductions/median.js';
import { createMode } from './statistics/reductions/mode.js';
import { createQuantileSeq } from './statistics/reductions/quantileSeq.js';
import { createMad } from './statistics/reductions/mad.js';
import { createProd } from './statistics/reductions/prod.js';
import { createCumSum } from './statistics/reductions/cumsum.js';
import { createCorr } from './statistics/association/corr.js';
import { createGamma } from './probability/gamma.js';
import { createKldivergence } from './probability/kldivergence.js';

// Use a private scope so activation does not mutate the arithmetic registry.
const scope: Record<string, unknown> = {
  ...factoryScope,
  ...arithmeticFactories,
  add,
  divide,
  multiply,
  compare,
  smaller,
  smallerEq,
  larger,
  sum,
};
function bind<D, T>(create: ((deps: D) => T) & { fn: string }): T {
  const value = create(scope as D);
  scope[create.fn] = value;
  return value;
}
bind(createDotDivide);
bind(createIsNumeric);
bind(createIsInteger);
bind(createMap);
bind(createPartitionSelect);
export const nativeMedian = bind(createMedian);
export const nativeMode = bind(createMode);
export const nativeQuantileSeq = bind(createQuantileSeq);
export const nativeMad = bind(createMad);
export const nativeProd = bind(createProd);
export const nativeCumsum = bind(createCumSum);
export const nativeCorr = bind(createCorr);
export const nativeGamma = bind(createGamma);
export const nativeKldivergence = bind(createKldivergence);
