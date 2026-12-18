// Slice 6 fixture (Refs #2484, Refs #1855): each assertion is an upstream mathjs
// 15.3.0 `test/typescript-tests/testTypes.ts` chain assertion (same statements
// with `mathjs` compile clean). A chain method takes the result type of the
// first instance overload that accepts the held value and the call arguments.
import {
  chain,
  parse,
  type LUDecomposition,
  type MathArray,
  type MathJsChain,
  type MathNode,
  type MathType,
  type QRDecomposition,
  type Unit,
} from '@danielsimonjr/mathts-compat';

export const bigintOfNumber: MathJsChain<bigint> = chain(12).bigint();
export const booleanOfBoolean: MathJsChain<boolean> = chain(true).boolean();
export const numberOfString: MathJsChain<number> = chain('12').number();
export const stringOfString: MathJsChain<string> = chain('test').string();
export const unitOfNumber: MathJsChain<Unit> = chain(12).unit();
export const resolvedList: MathJsChain<MathNode[]> = chain([
  parse('1 + 1'),
  parse('1 + 1'),
]).resolve({});
export const lup: MathJsChain<LUDecomposition> = chain([
  [1, 2],
  [3, 4],
]).lup();
export const qr: MathJsChain<QRDecomposition> = chain([
  [1, 2],
  [3, 4],
]).qr();
export const absNumber: MathJsChain<number> = chain(1).abs();
export const absArray: MathJsChain<MathArray> = chain([1, 2]).abs();
export const addNumber: MathJsChain<MathType> = chain(1).add(2);
export const addArray: MathJsChain<MathType> = chain([1]).add(2);
export const cbrtNumber: MathJsChain<number> = chain(1).cbrt();
export const cubeNumber: MathJsChain<number> = chain(1).cube();
export const expNumber: MathJsChain<MathType> = chain(1).exp();
export const sumArray: MathJsChain<number> = chain([1, 2]).sum();

// done() returns the propagated held type.
export const absDone: number = chain(1).abs().done();
export const unitDone: Unit = chain(12).unit().done();

// The held type stays part of the chain type.
type NumberAsString = MathJsChain<number> extends MathJsChain<string> ? 'accepted' : 'rejected';
export const numberChainIsNotStringChain: NumberAsString = 'rejected';
