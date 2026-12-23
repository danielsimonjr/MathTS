/**
 * Laguerre, Hermite and HermiteE series (#1616), all 79 rows, against NumPy 2.5.5 values pinned
 * in `orthogonal-series-ref.json` (generator: `orthogonal-series-ref.py`).
 */
import { describe, it, expect } from 'vitest';
import {
  hermegauss,
  hermeval,
  hermmul,
  hermval,
  hermiteH,
  lagmul,
  lagval,
  laguerreL,
  rootsHermite,
  rootsLaguerre,
} from '../../src/index.js';
import { familyNames, testFunctionsAgainstNumpy } from '../helpers/orthogonal-series-oracle.js';

describe('Laguerre series against numpy.polynomial.laguerre', () => {
  testFunctionsAgainstNumpy(familyNames('lag'));
});
describe('Hermite series against numpy.polynomial.hermite', () => {
  testFunctionsAgainstNumpy(familyNames('herm'));
});
describe('HermiteE series against numpy.polynomial.hermite_e', () => {
  testFunctionsAgainstNumpy([...familyNames('herme'), 'hermegauss']);
});

describe('identities', () => {
  it('a unit coefficient gives the basis polynomial', () => {
    for (const x of [-1.5, 0, 0.75, 2]) {
      expect(hermval(x, [0, 0, 0, 1])).toBeCloseTo(hermiteH(3, x) as number, 12);
      expect(lagval(x, [0, 0, 0, 1])).toBeCloseTo(laguerreL(3, x) as number, 12);
    }
  });

  it('Gauss rules integrate products to the norms of the basis', () => {
    const h3 = [0, 0, 0, 1];
    const hermite = rootsHermite(6);
    const sum = (values: number[], weights: number[]) =>
      values.reduce((total, v, i) => total + v * weights[i], 0);
    expect(sum(hermval(hermite.nodes, hermmul(h3, h3)), hermite.weights)).toBeCloseTo(
      48 * Math.sqrt(Math.PI),
      9
    );
    const laguerre = rootsLaguerre(6);
    expect(sum(lagval(laguerre.nodes, lagmul(h3, h3)), laguerre.weights)).toBeCloseTo(1, 10);
    const rule = hermegauss(6);
    const values = hermeval(rule.nodes, h3).map((v) => v * v);
    expect(sum(values, rule.weights)).toBeCloseTo(6 * Math.sqrt(2 * Math.PI), 10);
  });

  it('hermegauss rejects a bad count', () => {
    expect(() => hermegauss(0)).toThrow(RangeError);
    expect(() => hermegauss(2.5)).toThrow(TypeError);
  });
});
