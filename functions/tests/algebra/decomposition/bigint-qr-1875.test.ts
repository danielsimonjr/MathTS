import { invokeRuntime } from '../../helpers/runtime-call.js';
import { expect, it } from 'vitest';
import { evaluate, multiply, qr, runWithConfig, sparse } from '../../../dist/index.js';

type Matrix = { toArray(): unknown[][] };
type Factors = { Q: Matrix; R: Matrix };

it('reconstructs integral entries beyond binary64 precision', () => {
  const n = 9007199254740993n;
  const a = [
    [3n * n, 0n],
    [4n * n, 5n],
  ];
  const { Q, R } = qr(sparse(a)) as Factors;
  const reconstructed = (multiply(Q, R) as Matrix).toArray();
  expect(reconstructed.map((row: unknown[]) => row.map(String))).toEqual(
    a.map((row) => row.map(String))
  );
});

it('factors the rectangular documentation example under bigint literals', () => {
  const result = invokeRuntime(runWithConfig, { number: 'bigint' }, () =>
    evaluate('qr([[1,-1,4],[1,4,-2],[1,4,2],[1,-1,0]])')
  ) as Factors;
  expect(
    result.R.toArray()
      .slice(0, 3)
      .map((row: unknown[], i: number) => Math.abs(Number(row[i])))
  ).toEqual([2, 5, 4]);
});
