// Slice 14 negative fixture (Refs #2484, Refs #1855): each INVALID line states a
// result or an argument that neither runtime gives or accepts.
import { all, create } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const a: string = math.createUnit('s14neg1'); // INVALID
export const b: number = math.createUnit({ s14neg2: '1 m' }); // INVALID
export const c = math.createUnit(42); // INVALID
