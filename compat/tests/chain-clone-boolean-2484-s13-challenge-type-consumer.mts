// Slice 13 challenge (Refs #2484, Refs #1855). Pinned mathjs 15.3.0 and compat
// both return a nested boolean array for a nested input:
// boolean([[1, 0], [0, 2]]) -> [[true, false], [false, true]].
// The s13 overload `boolean(readonly unknown[]): boolean[]` types the row as a
// boolean, so this assignment fails to compile (F1).
import { all, create } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const nestedRow: boolean[] = math.boolean([
  [1, 0],
  [0, 2],
])[0];
