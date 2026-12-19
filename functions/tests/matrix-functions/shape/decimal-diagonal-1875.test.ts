import { invoke } from '../../arithmetic/runtime-dispatch.js';
import { expect, it } from 'vitest';
import { bignumber, diag, evaluate, runWithConfig } from '../../../dist/index.js';

it('fills offset decimal diagonals with exact decimal zeros', () => {
  runWithConfig({ number: 'BigNumber' }, () => {
    for (const [offset, rows, cols] of [
      [-1, 4, 3],
      [0, 3, 3],
      [1, 3, 4],
    ]) {
      const m = invoke(evaluate, 'diag(1:3, k)', { k: offset }) as { toArray(): unknown[][] };
      const values = m.toArray();
      expect(values).toHaveLength(rows);
      values.forEach((row, i) => {
        expect(row).toHaveLength(cols);
        row.forEach((x, j) =>
          expect(x).toEqual(bignumber(j - i === offset ? Math.min(i, j) + 1 : 0))
        );
      });
    }
  });
});

it('preserves the scalar entries of a mixed diagonal without promoting its numeric padding', () => {
  const x = bignumber('12345678901234567890.125');
  expect(diag([x, 2])).toEqual([
    [x, 0],
    [0, 2],
  ]);
  expect(diag([x, x])).toEqual([
    [x, bignumber(0)],
    [bignumber(0), x],
  ]);
});
