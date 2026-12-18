import type { BoundInstanceConfig } from '../types/compat-types.js';

export const moduleDefaults = /* #__PURE__ */ Object.freeze({
  relTol: 1e-12,
  absTol: 1e-15,
  matrix: 'Matrix',
  number: 'number',
  numberFallback: 'number',
  precision: 64,
  predictable: false,
  randomSeed: null,
  legacySubset: false,
} as const satisfies BoundInstanceConfig);
