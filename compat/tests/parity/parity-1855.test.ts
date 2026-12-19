import { members } from './runtime.js';
import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as compat from '../../src/index.js';

type MatrixResult = { constructor: Function; toArray(): unknown };
type Surface = {
  DenseMatrix: new () => MatrixResult;
  matrix(data: number[] | number[][]): MatrixResult;
  lsolveAll(a: MatrixResult, b: MatrixResult): MatrixResult[];
  usolveAll(a: MatrixResult, b: MatrixResult): MatrixResult[];
  lup(a: MatrixResult): { L: MatrixResult; U: MatrixResult };
  qr(a: MatrixResult): { Q: MatrixResult; R: MatrixResult };
  sqrtm(a: MatrixResult): MatrixResult;
};

function matrices(m: Surface) {
  const a = m.matrix([
    [2, 1],
    [1, 4],
  ]);
  const b = m.matrix([1, 2]);
  const { L, U } = m.lup(a);
  const { Q, R } = m.qr(a);
  return [
    ...m.lsolveAll(
      m.matrix([
        [1, 0],
        [1, 1],
      ]),
      b
    ),
    ...m.usolveAll(
      m.matrix([
        [1, 1],
        [0, 1],
      ]),
      b
    ),
    L,
    U,
    Q,
    R,
    m.sqrtm(a),
  ];
}

describe('mathjs 15.3.0 parity (#1855)', () => {
  for (const mode of ['named', 'default', 'predictable', 'BigNumber'] as const) {
    const config =
      mode === 'BigNumber'
        ? { number: 'BigNumber' as const }
        : { predictable: mode === 'predictable' };
    const m = mode === 'named' ? compat : compat.create(compat.all, config);
    const ref = mode === 'named' ? oracle : oracle.create(oracle.all, config);
    it(mode + ' terminates zeta before reflection on NaN', () => {
      // The live oracle does not terminate. Follow the native Complex NaN convention.
      for (const [re, im] of [
        [NaN, 1],
        [1, NaN],
      ]) {
        const result = Reflect.apply(m.zeta, m, [m.complex(re, im)]);
        expect(result).toMatchObject({ re: NaN, im: NaN });
      }
    });
    if (mode === 'BigNumber') continue;
    it(mode + ' converts inverse trig arguments before domain checks', () => {
      for (const [name, x] of [
        ['acos', 5n],
        ['asin', 5n],
        ['acosh', 0n],
        ['atanh', 5n],
        ['acot', 5n],
        ['acosh', '-0.5'],
        ['asec', ''],
      ] as const) {
        const expected = Reflect.apply(ref[name], ref, [x]);
        const actual = Reflect.apply(m[name], m, [x]) as { re: number; im: number } | number;
        if (typeof expected === 'number') expect(actual).toBe(expected);
        else {
          expect(actual).toBeInstanceOf(m.Complex);
          if (typeof actual === 'number') throw new Error('Expected Complex');
          expect(actual.re).toBe(expected.re);
          expect(actual.im).toBe(expected.im);
        }
      }
    });
    it(mode + ' preserves fraction signs and rejects implicit conversion in arg', () => {
      for (const x of ['-0', '-2/5', '-7/2', '1/3', '7/2']) {
        expect(m.string(m.fraction(x))).toBe(ref.string(ref.fraction(x)));
      }
      expect(m.string(m.fraction(-2, 5))).toBe(ref.string(ref.fraction(-2, 5)));
      const phase = () => Reflect.apply(ref.arg, ref, [ref.fraction(1, 3)]);
      expect(phase).toThrow(TypeError);
      try {
        phase();
      } catch (error) {
        const call = () => Reflect.apply(m.arg, m, [m.fraction(1, 3)]);
        expect(call).toThrow(TypeError);
        expect(call).toThrow(error as Error);
      }
    });
    it(mode + ' owns every matrix result', () => {
      const surface = m as Surface;
      const expected = matrices(members(ref, 'matrix', 'DenseMatrix') as Surface);
      const actual = matrices(surface);
      expect(actual).toHaveLength(expected.length);
      actual.forEach((value, i) => {
        expect(value.constructor.name).toBe(expected[i].constructor.name);
        expect(value).toBeInstanceOf(surface.DenseMatrix);
        expect(value.toArray()).toEqual(expected[i].toArray());
      });
    });
  }
});
