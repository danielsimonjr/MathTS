import { createHash } from 'node:crypto';
import { it, expect } from 'vitest';
import {
  primeKnot,
  primeKnotNames,
  analyzeDiagram,
  jonesPolynomial,
  linkSignature,
  linkDeterminant,
} from '../src/index.js';

it('matches the independent KnotInfo 2026.12.16 aggregate through eight crossings', () => {
  const names = [1, 1, 2, 3, 7, 21].flatMap((n, i) =>
    Array.from({ length: n }, (_, j) => String(i + 3) + '_' + (j + 1))
  );
  expect(primeKnotNames).toEqual(names);
  const observations = names.map((name) => {
    const knot = primeKnot(name);
    expect(knot.crossings).toHaveLength(Number(name[0]));
    expect(analyzeDiagram(knot).components).toHaveLength(1);
    const jones = jonesPolynomial(knot);
    expect(jonesPolynomial(knot, 'state-sum')).toEqual(jones);
    const terms = jones.terms
      .map(([[x], v]) => {
        expect(v.denominator).toBe(1n);
        expect(x % 2 === 0).toBe(true);
        return [x / 2, Number(v.numerator)];
      })
      .reverse();
    return [name, terms, linkSignature(knot), Number(linkDeterminant(knot))];
  });
  // Generated from the external reference by tools/compare-knotinfo.py.
  expect(createHash('sha256').update(JSON.stringify(observations)).digest('hex')).toBe(
    '9188a6f8da8d559ebd2457cee12a9e321d4dae772a2e9fdd8b47118b426b1fe1'
  );
});
it('rejects absent entries and inherited property names', () => {
  expect(() => primeKnot('0_1')).toThrow();
  expect(() => primeKnot('9_1')).toThrow();
  expect(() => primeKnot('constructor')).toThrow();
});
