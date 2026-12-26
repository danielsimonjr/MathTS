import { it, expect } from 'vitest';
import { abelianization } from '@danielsimonjr/mathts-algebra';
import {
  classifySurface,
  projectivePlaneComplex,
  squareSurface,
  sphereComplex,
  simplicialComplex as make,
  simplicialHomology,
  fundamentalPresentation,
} from '../src/index.js';
it('classifies closed surfaces and compares H1 with the fundamental group abelianization', () => {
  for (const [k, orientable, genus, rank, torsion] of [
    [sphereComplex(2), true, 0, 0, []],
    [squareSurface('torus'), true, 1, 2, []],
    [squareSurface('klein'), false, 2, 1, [2n]],
    [projectivePlaneComplex(), false, 1, 0, [2n]],
  ] as const) {
    expect(classifySurface(k)).toEqual({
      orientable,
      genus,
      boundaryComponents: 0,
    });
    const h = simplicialHomology(k)[1];
    expect(h).toEqual({ freeRank: rank, torsion });
    expect(abelianization(fundamentalPresentation(k))).toEqual(h);
  }
});
it('handles boundaries and rejects disconnected and singular complexes', () => {
  expect(classifySurface(make([[0, 1, 2]]))).toEqual({
    orientable: true,
    genus: 0,
    boundaryComponents: 1,
  });
  expect(() =>
    classifySurface(
      make([
        [0, 1, 2],
        [0, 3, 4],
      ])
    )
  ).toThrow(/vertex/);
  expect(() =>
    classifySurface(
      make([
        [0, 1, 2],
        [0, 1, 3],
        [0, 1, 4],
      ])
    )
  ).toThrow(/edge/);
  expect(() => classifySurface(sphereComplex(1))).toThrow();
  expect(() => fundamentalPresentation(sphereComplex(0))).toThrow();
  expect(() => squareSurface(JSON.parse('"sphere"'))).toThrow();
});
