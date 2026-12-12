// Slice 16 negative fixture (Refs #2484, Refs #1855): each INVALID line states a
// result that neither runtime gives.
import { all, create } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const a: number = math.nthRoots(8, 3); // INVALID
export const b: number[] = math.nthRoots(8, 3); // INVALID
export const c: number = math.chain(8).nthRoots(3).done(); // INVALID
