// Slice 15 fixture (Refs #2484, Refs #1855): the upstream mathjs 15.3.0
// `test/typescript-tests/testTypes.ts` `divide`, `dotDivide`, `dotMultiply` and
// `dotPow` chain assertions, plus the direct calls behind them.
import {
  all,
  create,
  type MathJsChain,
  type MathNumericType,
  type MathType,
  type Matrix,
  type Unit,
} from '@danielsimonjr/mathts-compat';

const math = create(all);
const m = math.matrix([
  [1, 2],
  [3, 4],
]);

export const uu: MathJsChain<number | Unit> = math.chain(math.unit('3 m')).divide(math.unit('1 s'));
export const un: MathJsChain<Unit> = math.chain(math.unit('3 m')).divide(6);
export const an: MathJsChain<MathType> = math.chain([1, 2, 3]).divide(6);
export const dd: MathJsChain<MathNumericType> = math.chain(1).dotDivide(2);
export const dm: MathJsChain<MathNumericType> = math.chain(1).dotMultiply(2);
export const dp: MathJsChain<MathNumericType> = math.chain(1).dotPow(2);
export const ddm: MathJsChain<Matrix> = math.chain(m).dotDivide(2);
export const dmm: MathJsChain<Matrix> = math.chain(m).dotMultiply(2);
export const dpm: MathJsChain<Matrix> = math.chain(m).dotPow(2);

export const direct: [number | Unit, Unit, Unit, number] = [
  math.divide(math.unit('3 m'), math.unit('1 m')),
  math.divide(math.unit('3 m'), 6),
  math.dotMultiply(2, math.unit('2 m')),
  math.dotDivide(1, 2),
];
export const matrices: Matrix[] = [
  math.dotDivide(2, m),
  math.dotPow(m, m),
  math.dotMultiply([[1]], m),
];
