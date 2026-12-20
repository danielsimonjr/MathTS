/**
 * Tests for pad — pad each axis by [before, after] amounts.
 *
 * Coverage:
 *  1.  Constant mode with default fill 0.
 *  2.  Constant mode with explicit constantValue.
 *  3.  Edge mode: boundary element is repeated in pad region.
 *  4.  Reflect mode: values mirrored across boundary (excluding boundary).
 *  5.  Pad width 0 on all axes is identity (returns copy of input).
 *  6.  Asymmetric pads ([2,0] on one axis, [0,1] on another).
 *  7.  Mismatched padWidths.length throws.
 *  8.  Reflect mode with pad >= axis size throws.
 *  9.  Axis labels preserved from input.
 *  10. Rank-1 constant pad.
 *  11. Rank-3 constant pad.
 *  12. Edge mode on a 1-D vector.
 *  13. Reflect mode on a 1-D vector with [1,1].
 *  14. Pad with [0,0] on all axes yields same data.
 */

import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { Tensor } from '../../src/Tensor';
import { Index } from '../../src/named-index';
import { pad } from '../../src/operations/pad';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function seq(n: number, start = 0): Float64Array {
  const d = new Float64Array(n);
  for (let i = 0; i < n; i++) d[i] = start + i;
  return d;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('pad', () => {
  it('1. Constant mode with default fill 0: 3×4 → 5×6 with [1,1] padding', () => {
    const t = new Tensor([3, 4], seq(12));
    const p = pad(t, [
      [1, 1],
      [1, 1],
    ]);
    expect([...p.shape]).toEqual([5, 6]);
    // First row all 0
    for (let j = 0; j < 6; j++) expect(p.data[j]).toBe(0);
    // Last row all 0
    for (let j = 24; j < 30; j++) expect(p.data[j]).toBe(0);
    // Second row: [0, 0,1,2,3, 0]
    expect(p.data[6]).toBe(0);
    expect(p.data[7]).toBe(0);
    expect(p.data[8]).toBe(1);
    expect(p.data[9]).toBe(2);
    expect(p.data[10]).toBe(3);
    expect(p.data[11]).toBe(0);
  });

  it('2. Constant mode with explicit constantValue=9', () => {
    const t = new Tensor([2, 2], new Float64Array([1, 2, 3, 4]));
    const p = pad(
      t,
      [
        [1, 0],
        [0, 1],
      ],
      { mode: 'constant', constantValue: 9 }
    );
    // output shape [3, 3]
    expect([...p.shape]).toEqual([3, 3]);
    // first row should be [9, 9, 9]
    expect(p.data[0]).toBe(9);
    expect(p.data[1]).toBe(9);
    expect(p.data[2]).toBe(9);
    // second row: [1, 2, 9]
    expect(p.data[3]).toBe(1);
    expect(p.data[4]).toBe(2);
    expect(p.data[5]).toBe(9);
    // third row: [3, 4, 9]
    expect(p.data[6]).toBe(3);
    expect(p.data[7]).toBe(4);
    expect(p.data[8]).toBe(9);
  });

  it('3. Edge mode: boundary element repeated', () => {
    // [1,2,3,4,5] → edge pad [2,1] → [1,1,1,2,3,4,5,5]
    const t = new Tensor([5], new Float64Array([1, 2, 3, 4, 5]));
    const p = pad(t, [[2, 1]], { mode: 'edge' });
    expect([...p.shape]).toEqual([8]);
    expect([...p.data]).toEqual([1, 1, 1, 2, 3, 4, 5, 5]);
  });

  it('4. Reflect mode: mirrors values (excluding boundary)', () => {
    // [1,2,3,4,5] → reflect pad [2,2] → [3,2,1,2,3,4,5,4,3]
    const t = new Tensor([5], new Float64Array([1, 2, 3, 4, 5]));
    const p = pad(t, [[2, 2]], { mode: 'reflect' });
    expect([...p.shape]).toEqual([9]);
    expect([...p.data]).toEqual([3, 2, 1, 2, 3, 4, 5, 4, 3]);
  });

  it('5. Pad width 0 on all axes is identity', () => {
    const data = seq(6);
    const t = new Tensor([2, 3], data);
    const p = pad(t, [
      [0, 0],
      [0, 0],
    ]);
    expect([...p.shape]).toEqual([2, 3]);
    expect([...p.data]).toEqual([...data]);
  });

  it('6. Asymmetric pads: [2,0] on axis 0, [0,1] on axis 1', () => {
    const t = new Tensor([2, 3], new Float64Array([1, 2, 3, 4, 5, 6]));
    const p = pad(t, [
      [2, 0],
      [0, 1],
    ]);
    // output shape [4, 4]
    expect([...p.shape]).toEqual([4, 4]);
    // first two rows all 0 (before-pad on axis 0)
    for (let i = 0; i < 8; i++) expect(p.data[i]).toBe(0);
    // row 2 (was row 0): [1,2,3,0]
    expect(p.data[8]).toBe(1);
    expect(p.data[9]).toBe(2);
    expect(p.data[10]).toBe(3);
    expect(p.data[11]).toBe(0);
    // row 3 (was row 1): [4,5,6,0]
    expect(p.data[12]).toBe(4);
    expect(p.data[13]).toBe(5);
    expect(p.data[14]).toBe(6);
    expect(p.data[15]).toBe(0);
  });

  it('7. Mismatched padWidths.length throws', () => {
    const t = new Tensor([3, 4], seq(12));
    expect(() => pad(t, [[1, 1]])).toThrow();
    expect(() =>
      pad(t, [
        [1, 1],
        [1, 1],
        [1, 1],
      ])
    ).toThrow();
  });

  it('8. Reflect mode with pad >= axis size throws', () => {
    const t = new Tensor([3], new Float64Array([1, 2, 3]));
    expect(() => pad(t, [[3, 0]], { mode: 'reflect' })).toThrow();
    expect(() => pad(t, [[2, 3]], { mode: 'reflect' })).toThrow();
  });

  it('9. Axis labels preserved from input', () => {
    const iA = new Index(2, { name: 'row' });
    const iB = new Index(3, { name: 'col' });
    const t = new Tensor([2, 3], seq(6), [iA, iB]);
    const p = pad(t, [
      [1, 0],
      [0, 1],
    ]);
    expect(p.axisLabels).toBeDefined();
    expect(p.axisLabels![0].name).toBe('row');
    expect(p.axisLabels![1].name).toBe('col');
    expect(p.axisLabels![0].id).toBe(iA.id);
    expect(p.axisLabels![1].id).toBe(iB.id);
  });

  it('10. Rank-1 constant pad: [3] → [6] with [2,1]', () => {
    const t = new Tensor([3], new Float64Array([7, 8, 9]));
    const p = pad(t, [[2, 1]]);
    expect([...p.shape]).toEqual([6]);
    expect([...p.data]).toEqual([0, 0, 7, 8, 9, 0]);
  });

  it('11. Rank-3 constant pad', () => {
    // shape [1,1,1] → [3,3,3] with [1,1] on all axes
    const t = new Tensor([1, 1, 1], new Float64Array([42]));
    const p = pad(t, [
      [1, 1],
      [1, 1],
      [1, 1],
    ]);
    expect([...p.shape]).toEqual([3, 3, 3]);
    // center element (index 13 = 1*9+1*3+1) should be 42
    expect(p.data[13]).toBe(42);
    // all others 0
    for (let i = 0; i < 27; i++) {
      if (i !== 13) expect(p.data[i]).toBe(0);
    }
  });

  it('12. Edge mode on 1-D vector [1,1]', () => {
    const t = new Tensor([4], new Float64Array([10, 20, 30, 40]));
    const p = pad(t, [[1, 1]], { mode: 'edge' });
    expect([...p.data]).toEqual([10, 10, 20, 30, 40, 40]);
  });

  it('13. Reflect mode on 1-D vector [1,1]', () => {
    // [a,b,c,d] reflect [1,1] → [b,a,b,c,d,c]
    const t = new Tensor([4], new Float64Array([1, 2, 3, 4]));
    const p = pad(t, [[1, 1]], { mode: 'reflect' });
    expect([...p.shape]).toEqual([6]);
    expect([...p.data]).toEqual([2, 1, 2, 3, 4, 3]);
  });

  it('14. Pad with [0,0] on all axes yields identical data', () => {
    const t = new Tensor([3, 2, 4], seq(24));
    const p = pad(t, [
      [0, 0],
      [0, 0],
      [0, 0],
    ]);
    expect([...p.shape]).toEqual([3, 2, 4]);
    expect([...p.data]).toEqual([...t.data]);
  });

  // -------------------------------------------------------------------------
  // Issue #1602: wrap / symmetric modes, mode validation, zero-size axes
  // -------------------------------------------------------------------------

  const ref = JSON.parse(
    readFileSync(new URL('./pad-numpy-ref.json', import.meta.url), 'utf8')
  ) as {
    numpy: string;
    cases: {
      name: string;
      mode: string;
      in: unknown;
      pad: [number, number][];
      shape: number[];
      out: number[];
    }[];
  };

  it('15. 1-D repros for every mode (NumPy 2.5.5 np.pad on [1,2,3], [[2,2]])', () => {
    const t = Tensor.fromNested([1, 2, 3]);
    const w = [[2, 2]] as [number, number][];
    expect([...pad(t, w, { mode: 'wrap' }).data]).toEqual([2, 3, 1, 2, 3, 1, 2]);
    expect([...pad(t, w, { mode: 'symmetric' }).data]).toEqual([2, 1, 1, 2, 3, 3, 2]);
    expect([...pad(t, w, { mode: 'reflect' }).data]).toEqual([3, 2, 1, 2, 3, 2, 1]);
    expect([...pad(t, w, { mode: 'edge' }).data]).toEqual([1, 1, 1, 2, 3, 3, 3]);
    expect([...pad(t, w, { mode: 'constant' }).data]).toEqual([0, 0, 1, 2, 3, 0, 0]);
  });

  it('16. Unknown mode throws, naming the mode', () => {
    const t = Tensor.fromNested([1, 2, 3]);
    expect(() => pad(t, [[2, 2]], { mode: 'zzz' as never })).toThrow(/zzz/);
    expect(() => pad(t, [[0, 0]], { mode: 'Wrap' as never })).toThrow(/Wrap/);
  });

  it('17. Differential sweep against NumPy reference (all modes, 1-D/2-D, asymmetric, big pads)', () => {
    expect(ref.numpy).toMatch(/^\d+\.\d+/);
    expect(ref.cases.length).toBeGreaterThan(0);
    for (const c of ref.cases) {
      const flat = (c.in as unknown[]).flat(Infinity) as number[];
      const shape: number[] = [];
      let cur: unknown = c.in;
      while (Array.isArray(cur)) {
        shape.push(cur.length);
        cur = cur[0];
      }
      const t = new Tensor(shape, new Float64Array(flat));
      const p = pad(t, c.pad, { mode: c.mode as 'wrap' });
      expect([...p.shape], c.name).toEqual(c.shape);
      expect([...p.data], c.name).toEqual(c.out);
    }
  });

  it('18. Independent index-formula check for wrap / symmetric / reflect (1-D)', () => {
    const data = [5, 7, 11, 13, 17];
    const n = data.length;
    const t = new Tensor([n], new Float64Array(data));
    const mod = (a: number, m: number) => ((a % m) + m) % m;
    for (const [b, a] of [
      [0, 0],
      [1, 3],
      [4, 4],
      [12, 9],
    ] as [number, number][]) {
      const w = pad(t, [[b, a]], { mode: 'wrap' }).data;
      const s = pad(t, [[b, a]], { mode: 'symmetric' }).data;
      for (let o = 0; o < n + b + a; o++) {
        const x = o - b;
        expect(w[o]).toBe(data[mod(x, n)]);
        // symmetric: reflect x into [0, n) by folding with period 2n
        const r = mod(x, 2 * n);
        expect(s[o]).toBe(data[r < n ? r : 2 * n - 1 - r]);
      }
    }
    // reflect (widths < n): fold with period 2(n-1)
    const rf = pad(t, [[3, 4]], { mode: 'reflect' }).data;
    for (let o = 0; o < n + 7; o++) {
      const r = mod(o - 3, 2 * (n - 1));
      expect(rf[o]).toBe(data[r < n ? r : 2 * (n - 1) - r]);
    }
  });

  it('19. Symmetry properties: symmetric mirrors the edge, wrap is periodic', () => {
    const t = Tensor.fromNested([4, 8, 15, 16, 23]);
    const s = pad(t, [[3, 3]], { mode: 'symmetric' }).data;
    for (let k = 0; k < 3; k++) {
      expect(s[2 - k]).toBe(s[3 + k]); // left pad mirrors first elements
      expect(s[s.length - 3 + k]).toBe(s[s.length - 4 - k]);
    }
    const w = pad(t, [[10, 10]], { mode: 'wrap' }).data;
    for (let i = 0; i + 5 < w.length; i++) expect(w[i + 5]).toBe(w[i]);
  });

  it('20. 2-D wrap/symmetric with different pads per axis preserve axis labels', () => {
    const iA = new Index(2, { name: 'row' });
    const iB = new Index(3, { name: 'col' });
    const t = new Tensor([2, 3], new Float64Array([1, 2, 3, 4, 5, 6]), [iA, iB]);
    for (const mode of ['wrap', 'symmetric'] as const) {
      const p = pad(
        t,
        [
          [1, 2],
          [2, 1],
        ],
        { mode }
      );
      expect([...p.shape]).toEqual([5, 6]);
      expect(p.axisLabels![0].id).toBe(iA.id);
      expect(p.axisLabels![1].id).toBe(iB.id);
    }
  });

  it('21. Zero-size axis: constant works, other modes with a nonzero pad throw', () => {
    const z = new Tensor([0], new Float64Array(0));
    const c = pad(z, [[2, 1]], { constantValue: 4 });
    expect([...c.data]).toEqual([4, 4, 4]);
    for (const mode of ['edge', 'reflect', 'wrap', 'symmetric'] as const) {
      expect(() => pad(z, [[1, 1]], { mode }), mode).toThrow(/empty axis 0/);
      // NumPy only raises when the pad on that axis is nonzero.
      expect(pad(z, [[0, 0]], { mode }).data.length).toBe(0);
    }
  });
});
