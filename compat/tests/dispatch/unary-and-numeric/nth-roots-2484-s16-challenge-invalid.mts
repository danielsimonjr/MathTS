// Slice 16 challenge fixture (Refs #2484, Refs #1855): each INVALID line passes an
// argument that pinned mathjs 15.3.0 rejects in its declaration AND that both
// runtimes reject with "Unexpected type of argument in function nthRoots".
import { all, bignumber, create, nthRoots } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const a = math.nthRoots([4, 9], 2); // INVALID
export const b = math.nthRoots(4n, 2); // INVALID
export const c = math.nthRoots(4, bignumber(2)); // INVALID
export const d = nthRoots([4, 9], 2); // INVALID
export const e = nthRoots(4n, 2); // INVALID
export const f = nthRoots(4, bignumber(2)); // INVALID
