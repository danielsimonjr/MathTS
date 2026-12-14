// Slice 16 fixture (Refs #2484, Refs #1855): the upstream mathjs 15.3.0
// `test/typescript-tests/testTypes.ts` `nthRoots` chain assertion, plus the
// direct calls behind it.
import { all, create, type Complex, type MathJsChain } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const chained: MathJsChain<Array<Complex>> = math.chain(1).nthRoots(5);
export const direct: Complex[][] = [
  math.nthRoots(8, 3),
  math.nthRoots(math.bignumber(8), 3),
  math.nthRoots(math.fraction(1, 4), 2),
  math.nthRoots('16', 4),
  math.nthRoots(math.complex(1, 1)),
];
export const named: Complex[] = math.chain(81).nthRoots(4).done();
