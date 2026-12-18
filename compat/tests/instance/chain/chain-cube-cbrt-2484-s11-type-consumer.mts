// Slice 11 fixture (Refs #2484, Refs #1855): the upstream mathjs 15.3.0
// `test/typescript-tests/testTypes.ts` `cube`/`cbrt` chain assertions whose
// declared results both runtimes return: a BigNumber, Fraction or Unit keeps
// its type (`cube(bignumber(8))` 512, `cube(fraction(1, 2))` 1/8,
// `cube(unit('2 m'))` `8 m^3`, `cbrt(bignumber(8))` 2).
import {
  all,
  create,
  type BigNumber,
  type Fraction,
  type MathJsChain,
  type Unit,
} from '@danielsimonjr/mathts-compat';

const math = create(all);

export const cbrtBig: MathJsChain<BigNumber> = math.chain(math.bignumber(1)).cbrt();
export const cubeBig: MathJsChain<BigNumber> = math.chain(math.bignumber(1)).cube();
export const cubeFraction: MathJsChain<Fraction> = math.chain(math.fraction(1, 2)).cube();
export const cubeUnit: MathJsChain<Unit> = math.chain(math.unit('furlong')).cube();

export const cubeBigValue: BigNumber = math.cube(math.bignumber(2));
export const cbrtBigValue: BigNumber = math.cbrt(math.bignumber(8));
export const cubeFractionValue: Fraction = math.cube(math.fraction(1, 2));
export const cubeUnitValue: Unit = math.cube(math.unit('2 m'));
export const cbrtUnitValue: Unit = math.cbrt(math.unit('8 m^3'));
