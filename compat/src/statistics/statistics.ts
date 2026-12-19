import {
  createOrderedStatistics as overrides,
  createOrderedQuantileSeq as quantile,
  type MathjsStatisticsContext,
} from '@danielsimonjr/mathts-statistics/internal';
import { withMathjsDispatchOrder } from '../dispatch/dispatch-order.js';
import type { KernelResolver } from '../types/compat-types.js';

export {
  createMathjsMedian,
  type MathjsStatisticsContext,
  type MathjsStatisticsName,
  type MathjsStatisticsDependencyName,
} from '@danielsimonjr/mathts-statistics/internal';

// The instance owns conversion precedence and signature ordering.
const dispatch: Parameters<typeof overrides>[1] = (typed, name, signatures) =>
  withMathjsDispatchOrder(typed as Parameters<typeof withMathjsDispatchOrder>[0], name, signatures);

/** Bind ordered statistics to the conversion rules of the current mathjs instance. */
export function mathjsStatisticsOverrides(context: MathjsStatisticsContext) {
  return overrides(context, dispatch);
}

/** Build the quantile function with the signature order of the instance. */
export function createMathjsQuantileSeq(resolve: KernelResolver) {
  return quantile(resolve, dispatch);
}
