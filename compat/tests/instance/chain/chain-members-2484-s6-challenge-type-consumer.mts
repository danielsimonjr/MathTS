// Slice 6 challenge findings F2-F5 (Refs #2484, Refs #1855): chain results that
// mathjs 15.3.0 declares and both runtimes produce. Compiled clean under strict
// NodeNext by chain-generic-2484-s4-challenge.test.ts.
import {
  bignumber,
  chain,
  fraction,
  matrix,
  type BigNumber,
  type Complex,
  type Fraction,
  type Matrix,
} from '@danielsimonjr/mathts-compat';

// F2: Fraction chain loses its type (runtime: Fraction in both).
export const fracAbs: Fraction = chain(fraction(1, 2)).abs().done();
// F3: matrix * matrix (runtime: Matrix in both).
export const matMul: Matrix = chain(
  matrix([
    [1, 2],
    [3, 4],
  ])
)
  .multiply(
    matrix([
      [1, 2],
      [3, 4],
    ])
  )
  .done();
// F4: typeOf always yields a string (runtime: 'number' in both).
export const kind: string = chain(1).typeOf().done();
// F5: BigNumber round stays BigNumber; sqrt of a negative BigNumber is a Complex
// in both runtimes (mathjs declares BigNumber, which contradicts both).
export const bigSqrt: BigNumber | Complex = chain(bignumber(2)).sqrt().done();
export const bigRound: BigNumber = chain(bignumber(2)).round().done();
