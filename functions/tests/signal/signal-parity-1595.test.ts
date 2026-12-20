/**
 * Regression tests for #1595 (SIG-BUG-2): orthonormal DST-II, plateau peaks,
 * butter btype validation, closed-form firls, scaled firwinBandpass, and
 * zpk2sos with plain { re, im } roots.
 *
 * Reference values come from SciPy 1.18.1 (`scipy.fft.dst`, `find_peaks`,
 * `firls`, `firwin(scale=True)`, `zpk2sos`).
 */
import { describe, expect, it } from 'vitest';
import {
  butter,
  cheby1,
  dst,
  findPeaks,
  firls,
  firwinBandpass,
  idst,
  zpk2sos,
} from '../../src/index.js';

const close = (got: ArrayLike<number>, want: readonly number[], digits = 10): void => {
  expect(got.length).toBe(want.length);
  for (let i = 0; i < want.length; i++) expect(got[i]).toBeCloseTo(want[i], digits);
};

describe('#1595 BUG-15 dst / idst', () => {
  it('dst is the orthonormal DST-II', () => {
    close(dst([1, 2, 3, 4]), [4.619397662556434, -2.0, 1.913417161825449, -1.0]);
    close(
      dst([1, -2, 0.5, 3, 4]),
      [
        1.8050925775428046, -4.122748878418282, 2.4375481095764804, 0.054237307278285574,
        2.012461179749811,
      ]
    );
  });
  it('idst inverts dst (round trip)', () => {
    for (const x of [
      [1, 2, 3, 4],
      [1, -2, 0.5, 3, 4],
      [0.3, 0.1],
    ])
      close(idst(dst(x)), x, 12);
  });
});

describe('#1595 BUG-16 findPeaks plateaus', () => {
  it('reports plateau maxima at their middle-left index', () => {
    expect(Array.from(findPeaks([0, 1, 0, 2, 2, 0, 3, 1, 4, 0]))).toEqual([1, 3, 6, 8]);
    expect(Array.from(findPeaks([0, 3, 3, 3, 0, 1, 2, 2, 0]))).toEqual([2, 6]);
  });
  it('does not report plateaus that rise on one side or touch the boundary', () => {
    expect(Array.from(findPeaks([0, 2, 2, 3, 0]))).toEqual([3]);
    expect(Array.from(findPeaks([3, 3, 1, 0]))).toEqual([]);
  });
});

describe('#1595 BUG-17 butter btype validation', () => {
  it("accepts the 'highpass' alias", () => {
    const a = butter(4, 0.4, 'highpass' as never);
    const b = butter(4, 0.4, 'high');
    close(a.b, b.b, 12);
    close(a.a, b.a, 12);
    expect(a.b.every(Number.isFinite)).toBe(true);
  });
  it('throws TypeError for unknown btype names', () => {
    expect(() => butter(4, 0.4, 'bogus' as never)).toThrow(TypeError);
    expect(() => cheby1(3, 1, 0.4, 'bogus' as never)).toThrow(TypeError);
  });
});

describe('#1595 BUG-18 firls closed-form integrals', () => {
  it('matches SciPy firls', () => {
    close(
      firls(11, [0, 0.3, 0.4, 1], [1, 1, 0, 0]),
      [
        -0.038637749154217915, -0.06513960185765506, -0.01198466861818564, 0.12670641474858996,
        0.2797046086450261, 0.3464092358146578, 0.2797046086450261, 0.12670641474858996,
        -0.01198466861818564, -0.06513960185765506, -0.038637749154217915,
      ],
      11
    );
    close(
      firls(11, [0, 0.2, 0.4, 1], [1, 1, 0, 0]),
      [
        -0.034924945823318856, -0.03706418919272338, 0.02092361174137458, 0.13680553474169413,
        0.25622790313247223, 0.30710299979320105, 0.25622790313247223, 0.13680553474169413,
        0.02092361174137458, -0.03706418919272338, -0.034924945823318856,
      ],
      11
    );
    close(
      firls(31, [0, 0.2, 0.3, 0.5, 0.6, 1], [0, 0, 1, 1, 0, 0]),
      [
        0.010066796423199367, 0.0027762474096902864, 0.0005739821217854485, 0.010397061512765857,
        -0.007780102072815428, -0.0393544994301355, -0.01474932540998749, 0.030031637764216954,
        0.012542015389818025, 0.0073078401388641575, 0.07753097150881254, 0.04418128334142509,
        -0.16275106569874298, -0.20739429844351467, 0.0895603700658436, 0.30444131434354277,
        0.0895603700658436, -0.20739429844351467, -0.16275106569874298, 0.04418128334142509,
        0.07753097150881254, 0.0073078401388641575, 0.012542015389818025, 0.030031637764216954,
        -0.01474932540998749, -0.0393544994301355, -0.007780102072815428, 0.010397061512765857,
        0.0005739821217854485, 0.0027762474096902864, 0.010066796423199367,
      ],
      10
    );
  });
});

describe('#1595 BUG-19 firwinBandpass scaling', () => {
  it('scales the passband centre gain to 1, matching SciPy firwin', () => {
    close(
      firwinBandpass(21, [0.2, 0.5]),
      [
        2.2244311281669194e-18, 0.005866141434121407, 0.006472371195660643, -0.0006114586161418225,
        0.012641810178792222, 0.03503029870812116, -0.03251301714189596, -0.17094564692335956,
        -0.14068948448797913, 0.13069355017225925, 0.3056970252069152, 0.13069355017225925,
        -0.14068948448797913, -0.17094564692335956, -0.03251301714189596, 0.03503029870812116,
        0.012641810178792222, -0.0006114586161418225, 0.006472371195660643, 0.005866141434121407,
        2.2244311281669194e-18,
      ],
      10
    );
  });
});

describe('#1595 BUG-20 zpk2sos plain roots', () => {
  it('accepts plain { re, im } roots', () => {
    const sos = zpk2sos(
      [
        { re: -0.5, im: 0.5 },
        { re: -0.5, im: -0.5 },
      ] as never,
      [
        { re: 0.2, im: 0.3 },
        { re: 0.2, im: -0.3 },
      ] as never,
      1
    ) as number[][];
    expect(sos.length).toBe(1);
    close(sos[0], [1, 1, 0.5, 1, -0.4, 0.13], 12);
  });
});
