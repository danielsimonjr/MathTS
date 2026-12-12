// Slice 17 challenge (Refs #2484, Refs #1855): mathjs 15.3.0 declares the chain
// `index(this: MathJsChain<any[]>): MathJsChain<Index>` with no arguments, and
// both runtimes throw "chain function index cannot match rest parameter between
// chain value and additional arguments." for every line below.
import { all, create } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const a = math.chain([1, 2]).index(0); // INVALID
export const b = math.chain([1, 2]).index(math.range(0, 2)); // INVALID
