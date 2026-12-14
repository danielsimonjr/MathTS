// Slice 19 challenge fixture (Refs #2484, Refs #1855): both runtimes flatten a
// nested array in `pickRandom()` and hold one scalar element.
import { all, create, type MathJsChain } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const nested: MathJsChain<number> = math
  .chain([
    [1, 2],
    [3, 4],
  ])
  .pickRandom();
