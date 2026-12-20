/** Bind the native MathJS statistics mode to the instance dispatch registry. */
import {
  bindMathjsQuantile,
  bindMathjsStatistics,
  type MathjsStatisticsContext,
} from '@danielsimonjr/mathts-statistics/internal';
import type { KernelResolver } from '../types/compat-types.js';
import { withMathjsDispatchOrder } from '../dispatch/dispatch-order.js';

export {
  createMathjsMedian,
  type MathjsStatisticsContext,
  type MathjsStatisticsName,
  type MathjsStatisticsDependencyName,
} from '@danielsimonjr/mathts-statistics/internal';

const dispatch: Parameters<typeof bindMathjsQuantile>[1] = (resolve, name, signatures) =>
  withMathjsDispatchOrder(
    resolve('typed') as Parameters<typeof withMathjsDispatchOrder>[0],
    name,
    signatures
  );

/** Build the overrides with the conversion order of this instance. */
export function mathjsStatisticsOverrides(context: MathjsStatisticsContext) {
  return bindMathjsStatistics(context, dispatch);
}

/** Bind quantile selection for direct factory consumers. */
export function createMathjsQuantileSeq(resolve: KernelResolver) {
  return bindMathjsQuantile(resolve, dispatch);
}
