// Slice 19 fixture (Refs #2484, Refs #1855): `string` of an array and the
// chain `pickRandom(count)` from the upstream mathjs 15.3.0
// `test/typescript-tests/testTypes.ts`, plus the direct calls behind them.
import { all, create, type MathJsChain } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const flat: string[] = math.string([1, 2, 3]);
export const nested: string[][] = math.string([[1, 2]]);
export const scalar: string = math.string(1);
export const chained: MathJsChain<string[]> = math.chain([1, 2, 3]).string();
export const picked: MathJsChain<number[]> = math.chain([1, 2, 3]).pickRandom(2);
export const one: MathJsChain<number> = math.chain([1, 2, 3]).pickRandom();
export const mixed: (string | string[])[] = math.string([1, [2]]);
export const nestedPick: MathJsChain<number[]> = math
  .chain([
    [1, 2],
    [3, 4],
  ])
  .pickRandom(2);
