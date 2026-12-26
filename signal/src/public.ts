export * from './signal/index.js';
export * from './typed/signal.js';
export { whiten } from '@danielsimonjr/mathts-statistics/internal/analysis';
import {
  arithmeticFactories,
  factoryScope,
  add,
  multiply,
  divide,
} from '@danielsimonjr/mathts-arithmetic/internal';
import { createFreqz } from './signal/spectral/freqz.js';
import { createZpk2tf } from './signal/systems/zpk2tf.js';
export const freqz = createFreqz({ ...factoryScope, add, multiply, divide } as Parameters<
  typeof createFreqz
>[0]);
export const zpk2tf = createZpk2tf({
  ...factoryScope,
  add: arithmeticFactories.addScalar,
  multiply: arithmeticFactories.multiplyScalar,
} as Parameters<typeof createZpk2tf>[0]);
