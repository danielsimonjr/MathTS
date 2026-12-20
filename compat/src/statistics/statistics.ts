/** Bind the native MathJS statistics mode to the instance dispatch registry. */
import {
  bindCompatQuantile,
  bindCompatStatistics,
  type CompatStatisticsContext,
} from '@danielsimonjr/mathts-statistics/internal';
import type { KernelResolver } from '../types/compat-types.js';
import { withCompatDispatchOrder } from '../dispatch/dispatch-order.js';

export {
  createCompatMedian,
  type CompatStatisticsContext,
  type CompatStatisticsName,
  type CompatStatisticsDependencyName,
} from '@danielsimonjr/mathts-statistics/internal';

const dispatch: Parameters<typeof bindCompatQuantile>[1] = (resolve, name, signatures) =>
  withCompatDispatchOrder(
    resolve('typed') as Parameters<typeof withCompatDispatchOrder>[0],
    name,
    signatures
  );

/** Build the overrides with the conversion order of this instance. */
export function compatStatisticsOverrides(context: CompatStatisticsContext) {
  return bindCompatStatistics(context, dispatch);
}

/** Bind quantile selection for direct factory consumers. */
export function createCompatQuantileSeq(resolve: KernelResolver) {
  return bindCompatQuantile(resolve, dispatch);
}
