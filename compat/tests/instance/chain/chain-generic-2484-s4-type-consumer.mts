// Challenger fixture (Refs #2484, Refs #1855): every line holds under pinned
// mathjs 15.3.0 `MathJsChain<T>` (same statements with `mathjs` compile clean).
import { chain, type MathJsChain } from '@danielsimonjr/mathts-compat';

declare const held: MathJsChain<number>;

// F1: a method on MathJsChain<number> stays a MathJsChain<number>.
export const f1: MathJsChain<number> = held.add(4);
// F2: done() after a method keeps the held type.
export const f2: number = held.add(4).done();
// F3: chain(3).sqrt().done() is number in mathjs.
export const f3: number = chain(3).sqrt().done();
// F4: format() chains to MathJsChain<string>.
export const f4: string = chain(3).format({}).done();
