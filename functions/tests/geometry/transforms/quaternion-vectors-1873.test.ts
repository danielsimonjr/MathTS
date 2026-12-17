import { expect, it } from 'vitest';
import * as m from '../../../dist/index.js';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';

const q = [1, 2, 3, 4],
  v = [1, 0, 0];
const cases = [
  ['quaternionMultiply', [q, q]],
  ['quaternionConjugate', [q]],
  ['quaternionNormalize', [q]],
  ['quaternionInverse', [q]],
  ['quaternionFromAxisAngle', [v, 0.5]],
  ['quaternionRotate', [q, v]],
  ['quaternionSlerp', [q, [0, 1, 0, 0], 0.3]],
  ['quaternionToEuler', [q]],
  ['quaternionLog', [q]],
  ['quaternionExp', [q]],
  ['quaternionPow', [q, 0.5]],
  ['quaternionFromEuler', [v]],
] as const;
for (const [name, args] of cases) {
  it(name + ' preserves matrix orientation and storage for direct and expression calls', () => {
    const expected = Reflect.apply(m[name], undefined, args) as number[];
    for (const column of [false, true]) {
      const box = (values: number[]) =>
        column ? m.sparse(values.map((x) => [x])) : DenseMatrix.fromArray([values]);
      const values = args.map((x) => (Array.isArray(x) ? box(x) : x));
      const keys = values.map((_, i) => 'arg' + i);
      const scope = Object.fromEntries(keys.map((k, i) => [k, values[i]]));
      for (const actual of [
        Reflect.apply(m[name], undefined, values),
        m.evaluate(name + '(' + keys.join(',') + ')', scope),
      ]) {
        expect(actual.toArray()).toEqual(column ? expected.map((x) => [x]) : [expected]);
        if (column) expect(actual.storage()).toBe('sparse');
        else expect(actual).toBeInstanceOf(DenseMatrix);
      }
    }
  });
}
it('uses the second operand storage when only the second quaternion is a matrix', () => {
  const second = SparseMatrix.fromDense(DenseMatrix.fromArray([q]));
  const result = m.quaternionMultiply(q, second);
  expect(result).toBeInstanceOf(SparseMatrix);
  expect(result.toArray()).toEqual([m.quaternionMultiply(q, q)]);
});

it('preserves sparse storage in both rotation conversions and returns the native axis-angle record', () => {
  const q = m.sparse([[0, 0, 0, 1]]);
  const r = m.quaternionToRotationMatrix(q);
  expect(r.toArray()).toEqual([
    [-1, 0, 0],
    [0, -1, 0],
    [0, 0, 1],
  ]);
  expect(m.quaternionFromRotationMatrix(r).toArray()).toEqual([[0], [0], [0], [1]]);
  expect(m.evaluate('quaternionFromRotationMatrix(quaternionToRotationMatrix(q))', { q })).toEqual(
    m.quaternionFromRotationMatrix(r)
  );
  expect(m.evaluate('quaternionToAxisAngle(q)', { q })).toEqual({
    axis: [0, 0, 1],
    angle: Math.PI,
  });
});
