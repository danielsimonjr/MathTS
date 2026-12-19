/** Exact repro from dogfood #785 */
import { variance } from '@danielsimonjr/mathts-statistics';

const v: number = variance([1, 2, 3, 4]);

type MustBeFalse<T extends false> = T;

// variance has no string signature
export type VarianceRejectsString = MustBeFalse<
  typeof variance extends (x: 'no') => unknown ? true : false
>;

export { v };
