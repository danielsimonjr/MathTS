import { type Distribution } from '../families/types.js';

/** Type guard for univariate {@link Distribution}. */
export function isDistribution(v: unknown): v is Distribution {
  return (
    v !== null &&
    typeof v === 'object' &&
    typeof (v as Distribution).pdf === 'function' &&
    typeof (v as Distribution).cdf === 'function' &&
    typeof (v as Distribution).sf === 'function'
  );
}
