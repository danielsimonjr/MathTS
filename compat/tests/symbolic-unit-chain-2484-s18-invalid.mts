// Slice 18 negative fixture (Refs #2484, Refs #1855): each INVALID line states a
// result that neither runtime gives.
import { all, create, type MathNode } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const a: number = math.chain('123').fraction(2).done(); // INVALID
export const b: MathNode = math.rationalize('x/2+1', true); // INVALID
export const c: string = math.chain(math.unit('ft')).splitUnit([]).done(); // INVALID
export const d: number = math.chain('1.23').rationalize().done(); // INVALID
