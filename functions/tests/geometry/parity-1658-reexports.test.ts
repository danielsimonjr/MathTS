import { describe, it, expect } from 'vitest';
import * as F from '../../src/index.js';
import * as G from '@danielsimonjr/mathts-geometry';

const PARITY_1658_SYMBOLS = [
  'smoothMesh',
  'sokalSneathDissimilarity',
  'solidRegionQ',
  'spatialBoundaryCorrection',
  'spatialObservationRegionQ',
  'spatialPointSelect',
  'sphere',
  'sphericalShell',
  'squaredEuclideanDistance',
  'sssTriangle',
  'subdivisionRegion',
  'tetrahedron',
  'torus',
  'transformationFunction',
  'transformationMatrix',
  'travelDistance',
  'travelTime',
  'triangleCenter',
  'triangulateMesh',
  'truncatedPolyhedron',
  'tube',
  'unconstrainedParameters',
  'uniformPolyhedron',
  'windingCount',
  'windingPolygon',
  'yuleDissimilarity',
] as const;

describe('Parity #1658: functions re-exports from geometry', () => {
  it('exports all 26 symbols with strict reference identity to @danielsimonjr/mathts-geometry', () => {
    expect(PARITY_1658_SYMBOLS.length).toBe(26);
    const funcMap: Record<string, unknown> = F;
    const geomMap: Record<string, unknown> = G;
    for (const sym of PARITY_1658_SYMBOLS) {
      expect(typeof funcMap[sym], `${sym} missing from functions`).toBe('function');
      expect(typeof geomMap[sym], `${sym} missing from geometry`).toBe('function');
      expect(funcMap[sym], `${sym} reference mismatch`).toBe(geomMap[sym]);
    }
  });
});
