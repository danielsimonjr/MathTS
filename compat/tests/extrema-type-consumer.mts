import {
  all,
  bignumber,
  create,
  max,
  min,
  unit,
  type BigNumber,
  type Unit,
} from '@danielsimonjr/mathts-compat';

export const least: number = min(4, 3, 2);
export const greatestLength: Unit = max([unit('3 cm'), unit('5 cm')]);
export const decimalMinimum: BigNumber = create(all).min(bignumber(4), bignumber(2));
export const columnMaxima: number[] = create(all).max(
  [
    [1, 2],
    [3, 4],
  ],
  0
);
