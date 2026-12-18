// Slice 15 negative fixture (Refs #2484, Refs #1855): each INVALID line states a
// result that neither runtime gives.
import { all, create, type Unit } from '@danielsimonjr/mathts-compat';

const math = create(all);
const m = math.matrix([[1, 2]]);

export const a: Unit = math.divide(2, 6); // INVALID
export const b: number = math.divide(math.unit('3 m'), 6); // INVALID
export const c: number = math.dotPow(-8, 1 / 3); // INVALID
export const d: number[] = math.dotDivide(m, 2); // INVALID
export const e: string = math.dotMultiply(1, 2); // INVALID
export const f: number = math.chain(math.unit('3 m')).divide(6).done(); // INVALID
