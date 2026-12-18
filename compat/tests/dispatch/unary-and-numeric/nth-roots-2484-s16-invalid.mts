// Slice 16 negative fixture (Refs #2484, Refs #1855): each INVALID line states a
// result or argument that neither runtime gives.
import { all, create } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const a: number = math.nthRoots(8, 3); // INVALID
export const b: number[] = math.nthRoots(8, 3); // INVALID
export const c: number = math.chain(8).nthRoots(3).done(); // INVALID
export const d = math.nthRoots([4, 9], 2); // INVALID
export const e = math.nthRoots(4n, 2); // INVALID
export const f = math.nthRoots(4, math.bignumber(2)); // INVALID
