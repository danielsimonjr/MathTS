// Slice 19 negative fixture (Refs #2484, Refs #1855): each INVALID line states a
// result that neither runtime gives.
import { all, create } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const a: string = math.string([1, 2, 3]); // INVALID
export const b: string = math.chain([1, 2, 3]).string().done(); // INVALID
export const c: number = math.chain([1, 2, 3]).pickRandom(2).done(); // INVALID
export const d: string[] = math.string([[1, 2]]); // INVALID
export const e: string[] = math.string([1, [2]]); // INVALID
