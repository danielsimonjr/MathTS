// Slice 6 challenge (Refs #2484, Refs #1855): chain results that mathjs 15.3.0
// declares and that both runtimes produce, but that compat's derived chain
// members leave as `unknown` or widen. Expected to FAIL under strict NodeNext
// until the instance overloads are narrowed; not wired into a vitest runner.
// Reproduce: bunx tsc --ignoreConfig --noEmit --strict --module nodenext --moduleResolution nodenext --skipLibCheck <this file>
import {
  bignumber,
  chain,
  fraction,
  matrix,
  type BigNumber,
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
// F5: BigNumber sqrt/round stay BigNumber (runtime: BigNumber in both).
export const bigSqrt: BigNumber = chain(bignumber(2)).sqrt().done();
export const bigRound: BigNumber = chain(bignumber(2)).round().done();
