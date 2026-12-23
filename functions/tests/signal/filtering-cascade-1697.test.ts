/**
 * Differential tests of the MATLAB rows of #1697: `zerophase`, `zp2ss`, `ctf`, `sos2ctf`,
 * `ctf2zp`, `zp2ctf`, `ctffilt` and `cascade`.
 *
 * Expected values: GNU Octave 8.4.0 with signal 1.4.5 for `zp2ss`; SciPy 1.18.1 and NumPy 2.5.5
 * for the rest, because Octave does not have these functions. Written by
 * functions/tests/fixtures/signal-filters-1697/signal-filters-1697-ref.py. A state-space
 * realization and a section order are not unique, so the tests compare the filter itself.
 */
import { describe, it, expect } from 'vitest';
import {
  cascade,
  ctf,
  ctf2zp,
  ctffilt,
  DigitalFilter,
  freqz,
  sos2ctf,
  ss2tf,
  zerophase,
  zp2ctf,
  zp2ss,
  type CtfSections,
} from '../../src/index.js';
import {
  expectClose,
  expectRangeError,
  expectTypeError,
  expectZpk,
  readReference,
  type Ba,
  type Zpk,
} from './oracle-1697.js';

interface MatlabRef {
  zp2ss: Ba;
  zerophase: Record<
    'ellip' | 'cheby2_bs' | 'mixed_phase' | 'delay',
    Ba & { w: number[]; h: number[]; phi: number[] }
  >;
  ctffilt: {
    sos: number[][];
    x: number[];
    y: number[];
    zi: number[][];
    y_zi: number[];
    zf: number[][];
    x2: number[][];
    y2_rows: number[][];
    y2_cols: number[][];
  };
  zp2ctf: Zpk & { tf: Ba; x: number[]; y: number[] };
  cascade: { sos1: number[][]; sos2: number[][]; y: number[] };
}

const ref = readReference<MatlabRef>('matlab');
const proto = readReference<{ proto: Zpk }>('scipy').proto;

/** Product of the rows of a coefficient matrix, as polynomials. */
function expand(rows: readonly (readonly number[])[]): number[] {
  let out = [1];
  for (const row of rows) {
    const next = new Array<number>(out.length + row.length - 1).fill(0);
    out.forEach((u, i) => row.forEach((v, j) => (next[i + j] += u * v)));
    out = next;
  }
  return out;
}

/** The first `n` coefficients; the rest must be zero. */
function trimTo(poly: readonly number[], n: number): number[] {
  for (const v of poly.slice(n)) expect(Math.abs(v)).toBeLessThan(1e-15);
  return poly.slice(0, n);
}

describe('zerophase (row 1)', () => {
  it('gives the amplitude of a linear-phase filter with its sign', () => {
    const w = [0, 0.3, Math.PI / 2, 2, Math.PI];
    // Type 1: 2 + 2 cos w. Type 3 (odd symmetry): H = 2 sin(w) exp(i (pi / 2 - w)).
    const even = zerophase([1, 2, 1], [1], w);
    expectClose(
      even.h,
      w.map((v) => 2 + 2 * Math.cos(v))
    );
    expectClose(
      even.phi,
      w.map((v) => -v)
    );
    const sign = zerophase([1, 1, 1, 1, 1], [1], w);
    // (sin(5w/2) / sin(w/2)) is negative between its zeros at 2 pi/5 and 4 pi/5.
    expectClose(
      sign.h,
      w.map((v) => 1 + 2 * Math.cos(v) + 2 * Math.cos(2 * v))
    );
    expect(sign.h[3]).toBeLessThan(0);
  });

  it('matches a dense phase unwrap for recursive and mixed-phase filters', () => {
    for (const c of Object.values(ref.zerophase)) {
      const got = zerophase(c.b, c.a, c.w);
      expectClose(got.phi, c.phi, 1e-10);
      expectClose(got.h, c.h, 1e-11);
    }
  });

  it('keeps h exp(i phi) equal to the frequency response and h smooth', () => {
    const { b, a } = ref.zerophase.ellip;
    const got = zerophase(b, a);
    expect(got.w).toHaveLength(512);
    const { h } = freqz(b, a, 512);
    expectClose(
      got.h.map((v, i) => ({ re: v * Math.cos(got.phi[i]), im: v * Math.sin(got.phi[i]) })),
      h,
      1e-11
    );
    for (let i = 1; i < 512; i++) expect(Math.abs(got.h[i] - got.h[i - 1])).toBeLessThan(0.1);
  });

  it('takes sections, CTF input and filter objects, and rejects wrong input', () => {
    const { sos } = ref.ctffilt;
    const sys = sos2ctf(sos);
    const direct = zerophase(expand(sys.B), expand(sys.A), 16);
    expectClose(zerophase(sos, undefined, 16).h, direct.h, 1e-11);
    expectClose(zerophase(sys, undefined, 16).h, direct.h, 1e-11);
    expectClose(zerophase([1, 1], [1], [0, 25], { fs: 100 }).h, [2, Math.SQRT2]);
    expectRangeError(zerophase, [1, NaN], [1]);
    expectRangeError(zerophase, [1], [0]);
    expectTypeError(zerophase, 'b', [1]);
  });
});

describe('zp2ss (row 2)', () => {
  it('has the transfer function that Octave gives', () => {
    const { A, B, C, D } = zp2ss(proto.z, proto.p, proto.k);
    const tf = ss2tf(A, B, C, D);
    // Octave's own ss2tf loses three digits (1.19999999999999 for 1.2).
    expectClose(tf.num, ref.zp2ss.b, 1e-11);
    expectClose(tf.den, ref.zp2ss.a, 1e-11);
    expect(A).toHaveLength(4);
  });

  it('handles a pure gain and rejects improper or complex systems', () => {
    const gain = zp2ss([], [], 3);
    expect(gain.D).toEqual([[3]]);
    expectRangeError(zp2ss, [1, 2], [3], 1);
    expectRangeError(zp2ss, [], [{ re: 1, im: 1 }], 1);
    expectTypeError(zp2ss, [], ['1'], 1);
  });
});

describe('cascaded transfer functions (rows 6, 13-15, 52, 59)', () => {
  const { sos, x } = ref.ctffilt;

  it('sos2ctf splits the sections and applies scale values', () => {
    const { B, A } = sos2ctf(sos);
    expect(B).toEqual(sos.map((r) => r.slice(0, 3)));
    expect(A).toEqual(sos.map((r) => r.slice(3)));
    const scaled = sos2ctf(sos, [2, 3, 5]);
    expectClose(
      expand(scaled.B),
      expand(B).map((v) => 30 * v)
    );
    expectRangeError(sos2ctf, sos, [1, 2, 3, 4]);
    expectRangeError(sos2ctf, [[1, 2, 3]]);
    expectRangeError(sos2ctf, []);
    expectTypeError(sos2ctf, [['1', 0, 0, 1, 0, 0]]);
  });

  it('ctffilt matches sosfilt, with initial states and along both axes', () => {
    const sys = sos2ctf(sos);
    expectClose(ctffilt(sys, x), ref.ctffilt.y);
    expectClose(ctffilt(sys.B, sys.A, x), ref.ctffilt.y);
    const state = ctffilt(sys, x, { zi: ref.ctffilt.zi });
    expectClose(state.y, ref.ctffilt.y_zi);
    expectClose(state.zf, ref.ctffilt.zf);
    expectClose(ctffilt(sys, ref.ctffilt.x2), ref.ctffilt.y2_rows);
    expectClose(ctffilt(sys, ref.ctffilt.x2, { axis: 0 }), ref.ctffilt.y2_cols);
    expect(ctffilt(sys, [])).toEqual([]);
    expectRangeError(ctffilt, [[1]], [[0]], x);
    expectRangeError(ctffilt, [[1], [1]], [[1]], x);
    expectRangeError(ctffilt, sys, x, { zi: [[0, 0]] });
    expectTypeError(ctffilt, sys, 'x');
  });

  it('zp2ctf and ctf2zp are inverse and match zpk2tf', () => {
    const { z, p, k, tf } = ref.zp2ctf;
    for (const sectionOrder of [2, 4]) {
      const sys = zp2ctf(z, p, k, { sectionOrder });
      expect(sys.B.every((row) => row.length === sectionOrder + 1)).toBe(true);
      expect(sys.B).toHaveLength(Math.ceil(7 / sectionOrder));
      expectClose(trimTo(expand(sys.B), 8), tf.b);
      expectClose(trimTo(expand(sys.A), 8), tf.a);
      expectClose(ctffilt(sys, ref.zp2ctf.x), ref.zp2ctf.y, 1e-11);
      if (sectionOrder === 2) {
        // Seven zeros at -1 come back from double roots, which hold half of the digits.
        expectZpk(ctf2zp(sys), { z, p, k }, 1e-7);
      }
    }
    const split = zp2ctf(z, p, k, { separateGain: true });
    expect(split.g).toBe(k);
    expectClose(ctffilt(split, ref.zp2ctf.x), ref.zp2ctf.y, 1e-11);
    expectZpk(ctf2zp([[0, 2, -4]], [[1, -0.5, 0]], 3), {
      z: [{ re: 2, im: 0 }],
      p: [
        { re: 0.5, im: 0 },
        { re: 0, im: 0 },
      ],
      k: 6,
    });
    expectRangeError(zp2ctf, z, p, k, { sectionOrder: 3 });
    expectRangeError(zp2ctf, [], [{ re: 0.1, im: 0.5 }], 1);
    expectTypeError(zp2ctf, ['1'], [0.5]);
    expectRangeError(ctf2zp, [[1]], [[0]]);
  });

  it('ctf reads a digital filter, with and without separate scale values', () => {
    const d = new DigitalFilter({ sos });
    const sys = ctf(d);
    expect(sys).toEqual(sos2ctf(sos));
    const split = ctf(d, { separateScaleValues: true });
    expect(split.g).toHaveLength(sos.length + 1);
    for (const row of split.B) expect(row[0]).toBe(1);
    expectClose(ctffilt(split, x), ref.ctffilt.y);
    const plain: CtfSections = ctf(new DigitalFilter({ b: [1, 2], a: [2, 1] }));
    expectClose(ctffilt(plain, [1, 0, 0]), [0.5, 0.75, -0.375]);
    expectTypeError(ctf, { sos });
  });

  it('cascade filters like its members in series and resolves the sample rate', () => {
    const { sos1, sos2, y } = ref.cascade;
    const d1 = new DigitalFilter({ sos: sos1, sampleRate: 100 });
    const d2 = new DigitalFilter({ sos: sos2, sampleRate: 100 });
    const all = cascade(d1, d2);
    expectClose(ctffilt(ctf(all), x), y, 1e-11);
    expect(all.sampleRate).toBe(100);
    expect(cascade(d1, d2, { sampleRate: 'normalized' }).sampleRate).toBeUndefined();
    expect(cascade(d1, d2, { sampleRate: 48000 }).sampleRate).toBe(48000);
    const other = new DigitalFilter({ sos: sos2, sampleRate: 200 });
    expectRangeError(cascade, d1, other);
    expectRangeError(cascade);
    expectTypeError(cascade, d1, 3);
    expectTypeError(cascade, d1, d2, { sampleRate: true });
  });
});
