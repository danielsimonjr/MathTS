import { members } from '../../parity/runtime.js';
/**
 * Dogfood #1264 and #1278 on the compat instance (batch B2).
 *
 * #1278: pow of a 0 x 0 matrix, and sqrtm, sylvester and kron of a native 0 x 0 DenseMatrix,
 * no longer return the Array `[]`. Since #1853 a native matrix becomes the compat matrix of the
 * same data, so each call gives what mathjs 15.3.0 gives for the mathjs Matrix of that data
 * (mathjs rejects most 0 x 0 operands: its `identity(0)` throws). A 2 x 0 kron result keeps
 * its shape. The sqrtm of a non-empty Matrix is a Matrix.
 * #1264: expm keeps the class and the storage of its argument.
 */
import { describe, expect, it } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { create, all } from '../../../src/index.js';
import * as mathjs from 'mathjs';

type Fn = (...a: unknown[]) => unknown;
const m = members(create(all), 'matrix') as Record<string, Fn>;
type BridgeMatrix = { storage(): string; size(): number[]; toArray(): unknown };

/** The size of a bridge matrix (`size()`), a native dense or a public CSR matrix (`rows`, `cols`). */
const sz = (r: unknown): number[] => {
  const x = r as { size?: unknown; rows: number; cols: number };
  return typeof x.size === 'function' ? (x.size as () => number[])() : [x.rows, x.cols];
};

const oracle = members(mathjs.create(mathjs.all), 'matrix') as Record<string, Fn>;

/**
 * #1853: a native matrix becomes the compat matrix of the same data, so a call with one gives
 * what mathjs gives for the mathjs Matrix of that data: the result as type, size and entries,
 * or the class and message of the error.
 */
const outcome = (run: () => unknown): string => {
  try {
    const r = run() as { type?: string; size(): number[]; toArray(): unknown };
    return `${r.type} ${JSON.stringify(r.size())} ${JSON.stringify(r.toArray())}`;
  } catch (error) {
    return `throws ${(error as Error).constructor.name}: ${(error as Error).message}`;
  }
};
const zeros = (rows: number, cols: number) => oracle.zeros(rows, cols);

const I2 = [
  [1, 0],
  [0, 1],
];

describe('#1278 compat pow of an empty matrix', () => {
  it('T13 a native 0 x 0 matrix gives the mathjs outcome of a 0 x 0 Matrix', () => {
    // #1550: `identity(0)` throws the mathjs validation error now, so the
    // identity row of the old table is a throw on the compat surface too.
    expect(() => m.pow(m.identity(0), 2)).toThrow(
      'Parameters in function identity must be positive integers'
    );
    expect(outcome(() => m.pow(DenseMatrix.zeros(0, 0), 2))).toBe(
      outcome(() => oracle.pow(zeros(0, 0), 2))
    );
  });

  it('T13 the other rows of the issue table throw the mathjs error (#1791)', () => {
    // mathjs 15.3.0 sizes `[]`, `matrix([])`, `sparse([])` and `zeros(0, 0)` as [0] (one
    // dimension), so `pow` rejects them; the expected outcome is the oracle's.
    const oracle = members(mathjs, 'matrix') as Record<string, Fn>;
    const calls: ((lib: Record<string, Fn>) => unknown)[] = [
      (lib) => lib.pow([], 2),
      (lib) => lib.pow([], 0),
      (lib) => lib.pow(lib.matrix([]), 2),
      (lib) => lib.pow(lib.sparse([]), 2),
      (lib) => lib.evaluate('zeros(0, 0)^2'),
    ];
    for (const call of calls) {
      let message = '';
      try {
        call(oracle);
      } catch (error) {
        message = (error as Error).message;
      }
      expect(message).toBe('For A^b, A must be 2 dimensional (A has 1 dimensions)');
      expect(() => call(m)).toThrow(message);
    }
  });
});

describe('#1264 compat expm keeps the class', () => {
  it('T13b a dense and a sparse Matrix keep their storage, a native 0 x 0 follows mathjs', () => {
    const d = m.expm(m.matrix(I2)) as BridgeMatrix;
    expect(Array.isArray(d)).toBe(false);
    expect(d.size()).toEqual([2, 2]);
    expect(d.storage()).toBe('dense');
    const s = m.expm(m.sparse(I2)) as BridgeMatrix;
    expect(Array.isArray(s)).toBe(false);
    expect(s.storage()).toBe('sparse');
    expect(outcome(() => m.expm(DenseMatrix.zeros(0, 0)))).toBe(
      outcome(() => oracle.expm(zeros(0, 0)))
    );
  });
});

describe('#1278 compat sqrtm, sylvester and kron of a native 0 x 0 matrix', () => {
  it('T14 each gives the mathjs outcome of a 0 x 0 Matrix', () => {
    const z = DenseMatrix.zeros(0, 0);
    const k = (lib: Record<string, Fn>) =>
      lib.matrix([
        [1, 2],
        [3, 4],
      ]);
    expect(outcome(() => m.sqrtm(z))).toBe(outcome(() => oracle.sqrtm(zeros(0, 0))));
    expect(outcome(() => m.sylvester(z, z, z))).toBe(
      outcome(() => oracle.sylvester(zeros(0, 0), zeros(0, 0), zeros(0, 0)))
    );
    expect(outcome(() => m.kron(z, k(m)))).toBe(outcome(() => oracle.kron(zeros(0, 0), k(oracle))));
  });

  it('T14 an n x 0 result keeps its shape', () => {
    const r = m.kron(DenseMatrix.zeros(2, 0), m.matrix([[1]]));
    expect(Array.isArray(r)).toBe(false);
    expect(sz(r)).toEqual([2, 0]);
  });

  it('T14 the adapter changes every factory with a 0 x 0 result, 1-D results stay Arrays', () => {
    expect(outcome(() => m.inv(DenseMatrix.zeros(0, 0)))).toBe(
      outcome(() => oracle.inv(zeros(0, 0)))
    );
    expect(m.flatten(DenseMatrix.zeros(0, 0))).toEqual([]);
  });
});

describe('#1278 compat sqrtm of a non-empty Matrix', () => {
  it('T15 a Matrix and a native DenseMatrix give the mathjs Matrix', () => {
    const r = m.sqrtm(
      m.matrix([
        [4, 0],
        [0, 9],
      ])
    ) as BridgeMatrix;
    expect(Array.isArray(r)).toBe(false);
    const v = r.toArray() as number[][];
    expect(v[0][0]).toBeCloseTo(2, 9);
    expect(v[0][1]).toBeCloseTo(0, 9);
    expect(v[1][0]).toBeCloseTo(0, 9);
    expect(v[1][1]).toBeCloseTo(3, 9);

    const native = m.sqrtm(
      DenseMatrix.fromArray([
        [4, 0],
        [0, 9],
      ])
    );
    expect(outcome(() => native)).toBe(
      outcome(() =>
        oracle.sqrtm(
          oracle.matrix([
            [4, 0],
            [0, 9],
          ])
        )
      )
    );
  });
});
