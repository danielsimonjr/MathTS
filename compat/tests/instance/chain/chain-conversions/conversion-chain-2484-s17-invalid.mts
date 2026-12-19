// Slice 17 negative fixture (Refs #2484, Refs #1855): each INVALID line states a
// result that neither runtime gives.
import { all, create } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const a: number = math.chain('12').numeric('bigint').done(); // INVALID
export const b: bigint = math.chain(12).numeric('BigNumber').done(); // INVALID
export const c: number = math.chain([12, 13]).index().done(); // INVALID
