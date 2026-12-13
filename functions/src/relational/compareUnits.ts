import { factory } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';

import { unitComparisonRow } from '@danielsimonjr/mathts-matrix/internal';

interface CompareUnitsDependencies {
  typed: TypedFunction;
}

export const createCompareUnits = /* #__PURE__ */ factory(
  'compareUnits',
  ['typed'],
  ({ typed }: CompareUnitsDependencies) => unitComparisonRow(typed)
);
