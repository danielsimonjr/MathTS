import { expect, it } from 'vitest';
import * as m from '../../../dist/index.js';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
it('preserves coefficient orientation in least-squares FIR design', () => {
  const bands = [0, 0.2, 0.3, 1],
    desired = [1, 1, 0, 0];
  const b = m.sparse(bands.map((v) => [v])),
    d = DenseMatrix.fromArray([desired]);
  const expected = m.firls(5, bands, desired);
  expect(m.firls(5, b, d).toArray()).toEqual(expected.map((v) => [v]));
  expect(m.evaluate('firls(5,b,d)', { b, d })).toEqual(m.firls(5, b, d));
});
it('retains complex roots and applies the resulting sections to a column signal', () => {
  const pair = [m.complex(0.4, 0.2), m.complex(0.4, -0.2)],
    p = m.matrix([pair]),
    z = m.matrix([]);
  const sections = m.zpk2sos(z, p, 1);
  expect(sections.toArray()).toEqual(m.zpk2sos([], pair, 1));
  const samples = [1, 0, 0, 0],
    x = m.sparse(samples.map((v) => [v]));
  expect(m.sosfilt(sections, x).toArray()).toEqual(
    m.sosfilt(m.zpk2sos([], pair, 1), samples).map((v) => [v])
  );
  expect(m.evaluate('sosfilt(zpk2sos(z,p,1),x)', { z, p, x })).toEqual(m.sosfilt(sections, x));
  expect(m.zpk2sos(z, z, 1).toArray()).toEqual([]);
});
