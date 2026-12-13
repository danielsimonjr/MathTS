import { BigNumber } from '@danielsimonjr/mathts-core';
import {
  BridgeDenseMatrix,
  factoryMatrix,
  factoryTyped,
} from '@danielsimonjr/mathts-matrix/internal';
import { createAtan2 } from './trig-factories/atan2.js';

/** The default factory used for collection arguments, including standalone calls. */
export const factoryAtan2 = createAtan2({
  typed: factoryTyped,
  matrix: factoryMatrix,
  BigNumber,
  DenseMatrix: BridgeDenseMatrix,
} as unknown as Parameters<typeof createAtan2>[0]);
