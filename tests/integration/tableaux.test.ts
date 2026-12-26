import { describe, it, expect } from 'vitest';
import { integerPartitionsGen } from '@danielsimonjr/mathts-functions';
import {
  standardTableauCount,
  standardTableaux,
  schurPolynomial,
  littlewoodRichardson,
  addLaurent,
  multiplyLaurent,
  laurent,
} from '../../algebra/src/index.js';

describe('partitions and tableau identities', () => {
  it('sums degrees to OEIS A000085 and their squares to n factorial', () => {
    const involutions = [1n, 1n, 2n, 4n, 10n, 26n, 76n, 232n, 764n, 2620n, 9496n];
    let factorial = 1n;
    for (let n = 0; n < involutions.length; n++) {
      if (n) factorial *= BigInt(n);
      const counts = integerPartitionsGen(n).map((shape) => {
        const count = standardTableauCount(shape);
        if (n <= 7) expect(BigInt(standardTableaux(shape).length)).toBe(count);
        return count;
      });
      expect(counts.reduce((s, c) => s + c, 0n)).toBe(involutions[n]);
      expect(counts.reduce((s, c) => s + c * c, 0n)).toBe(factorial);
    }
  });
  it('reconstructs small Schur products from Littlewood–Richardson coefficients', () => {
    const variables = ['x', 'y', 'z'];
    for (const left of [[1], [2], [1, 1], [2, 1]]) {
      const right = [2, 1];
      const size = left.reduce((a, b) => a + b, 3);
      let result = laurent(variables, []);
      for (const outer of integerPartitionsGen(size)) {
        const count = littlewoodRichardson(left, right, outer);
        expect(count).toBe(littlewoodRichardson(right, left, outer));
        for (let k = 0n; k < count; k++)
          result = addLaurent(result, schurPolynomial(outer, variables));
      }
      expect(result).toEqual(
        multiplyLaurent(schurPolynomial(left, variables), schurPolynomial(right, variables))
      );
    }
  });
});
