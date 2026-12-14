// Slice 7 fixture (Refs #2484, Refs #1855): the upstream mathjs 15.3.0
// `test/typescript-tests/testTypes.ts` ceil/fix/floor/round assertions on a
// collection or a Unit (same statements with `mathjs` compile clean). Both
// runtimes return an array for an array, a matrix for a matrix, and a Unit
// rounded in the valueless unit for a Unit.
import {
  ceil,
  chain,
  fix,
  floor,
  matrix,
  round,
  unit,
  bignumber,
  complex,
  fraction,
  type BigNumber,
  type Complex,
  type Fraction,
  type MathArray,
  type MathCollection,
  type MathJsChain,
  type Unit,
} from '@danielsimonjr/mathts-compat';

export const ceilList: MathJsChain<MathCollection> = chain([1]).ceil();
export const fixList: MathJsChain<MathCollection> = chain([1]).fix();
export const floorList: MathJsChain<MathCollection> = chain([1]).floor();
export const roundList: MathJsChain<MathCollection> = chain([1]).round();
export const ceilUnit: MathJsChain<Unit> = chain(unit('5.2cm')).ceil(unit('cm'));
export const fixUnit: MathJsChain<Unit> = chain(unit('5.2cm')).fix(unit('cm'));
export const floorUnit: MathJsChain<Unit> = chain(unit('5.2cm')).floor(unit('cm'));
export const roundUnit: MathJsChain<Unit> = chain(unit('5.2cm')).round(unit('cm'));
export const roundUnitPlaces: MathJsChain<Unit> = chain(unit('5.2cm')).round(2, unit('cm'));

export const ceilArray: MathCollection = ceil([1.2], 1);
export const floorMatrix: MathCollection = floor(matrix([1.2]));
export const fixUnitDirect: Unit = fix(unit('5.2cm'), unit('cm'));
export const roundUnitDirect: Unit = round(unit('5.2cm'), 1, unit('cm'));

// Challenge F2: element types other than number keep their type (both runtimes
// return an Array/Matrix of BigNumber, Fraction or Complex).
export const ceilBig: MathArray<BigNumber> = ceil([bignumber(1.2)]);
export const floorFraction: MathArray<Fraction> = floor([fraction(1, 3)]);
export const roundComplex: MathArray<Complex> = round([complex(1.25, 2.5)], 1);
export const fixBigMatrix: MathCollection<BigNumber> = fix(matrix([bignumber(-1.5)]));
