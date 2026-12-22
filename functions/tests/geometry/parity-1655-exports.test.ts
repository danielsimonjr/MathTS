/**
 * End-to-end surface & non-collision verification for issue #1655 exports from
 * `@danielsimonjr/mathts-functions`.
 */

import { describe, it, expect } from 'vitest';
import * as fns from '../../src/index.js';

describe('@danielsimonjr/mathts-functions — issue #1655 geometry export surface', () => {
  it('exports all new spatial, triangulation, transform, polyshape, and region symbols', () => {
    const expected = [
      'ConvexHull',
      'convhulln',
      'convexHull',
      'Delaunay',
      'delaunayn',
      'delaunayTriangulation',
      'DelaunayTriangulation',
      'Voronoi',
      'voronoin',
      'KDTree',
      'cKDTree',
      'BrayCurtisDistance',
      'CanberraDistance',
      'CorrelationDistance',
      'CosineDistance',
      'Rotation',
      'RigidTransform',
      'AffineTransform',
      'ScalingTransform',
      'TranslationTransform',
      'Triangulation',
      'triangulation',
      'edges',
      'freeBoundary',
      'boundaryFacets',
      'faceNormal',
      'vertexNormal',
      'featureEdges',
      'incenter',
      'circumcenter',
      'circumcircle',
      'pointLocation',
      'tsearchn',
      'nearestvertex',
      'vertexAttachments',
      'edgeAttachments',
      'barycentricToCartesian',
      'triangulationIsConnected',
      'AlphaShape',
      'alphaShape',
      'alphaSpectrum',
      'alphaTriangulation',
      'criticalAlpha',
      'inShape',
      'Polyshape',
      'polyshape',
      'addboundary',
      'boundary',
      'boundaryshape',
      'holes',
      'ishole',
      'isinterior',
      'isInterior',
      'issimplified',
      'inpolygon',
      'nsidedpoly',
      'numboundaries',
      'numRegions',
      'numsides',
      'overlaps',
      'polybuffer',
      'rectint',
      'regions',
      'rmboundary',
      'rmholes',
      'rmslivers',
      'polyRotate',
      'polyScale',
      'polySubtract',
      'polyUnion',
      'polyIntersect',
      'polyXor',
      'sortboundaries',
      'sortregions',
      'translate',
      'turningdist',
      'Region',
      'RegionDimension',
      'SignedRegionDistance',
      'Circle',
      'Disk',
      'Ball',
      'HalfLine',
      'InfiniteLine',
      'Triangle',
      'SASTriangle',
      'RegularPolygon',
      'Polygon',
      'Simplex',
      'ImplicitRegion',
      'MeshRegion',
      'Polyhedron',
      'Hexahedron',
      'Dodecahedron',
      'Icosahedron',
      'RegionUnion',
      'RegionDifference',
      'BooleanRegion',
      'TransformedRegion',
      'RandomPoint',
      'RandomPointConfiguration',
      'GeometricScene',
      'FindGeometricConjectures',
      'surfaceArea',
      'volume',
    ] as const;

    for (const name of expected) {
      expect(typeof Reflect.get(fns, name), `export ${name} must be defined`).toBe('function');
    }
  });

  it('preserves existing graph isConnected, arithmetic subtract, mathjs rotate, and QMC scale without collision', () => {
    // Graph isConnected on 2-node connected adjacency matrix.
    expect(
      fns.isConnected([
        [0, 1],
        [1, 0],
      ])
    ).toBe(true);
    // Arithmetic subtract.
    expect(fns.subtract(7, 3)).toBe(4);
    // Mathjs rotate on 2-D vector.
    const r = fns.rotate([1, 0], Math.PI / 2) as number[];
    expect(r[0]).toBeCloseTo(0, 12);
    expect(r[1]).toBeCloseTo(1, 12);
    // QMC scale on unit hypercube sample.
    expect(fns.scale([[0.5]], [0], [10])).toEqual([[5]]);
  });

  it('exercises end-to-end functions re-exports across every family', () => {
    // 4-D hull through functions barrel.
    const h4 = fns.convexHull([
      [0, 0, 0, 0],
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ]);
    expect(h4.volume).toBeCloseTo(1 / 24, 12);
    expect(h4.equations.length).toBe(5);

    // KDTree + Rotation + polyshape + Region through functions barrel.
    const kd = new fns.KDTree([
      [0, 0],
      [1, 0],
      [0, 1],
    ]);
    const q = kd.query([0.1, 0.1]);
    expect('index' in q && q.index).toBe(0);

    const rot = fns.Rotation.from_euler('z', Math.PI / 2);
    expect(rot.apply([1, 0, 0])[1]).toBeCloseTo(1, 12);

    const ps = fns.polySubtract(
      fns.polyshape([
        [0, 0],
        [2, 0],
        [2, 2],
        [0, 2],
      ]),
      fns.polyshape([
        [1, 1],
        [3, 1],
        [3, 3],
        [1, 3],
      ])
    );
    expect(ps.area()).toBeCloseTo(3, 11);

    expect(fns.volume(fns.Icosahedron())).toBeCloseTo((5 * (3 + Math.sqrt(5))) / 12, 11);
    expect(fns.surfaceArea(fns.Dodecahedron())).toBeCloseTo(
      3 * Math.sqrt(25 + 10 * Math.sqrt(5)),
      11
    );
    expect(fns.CosineDistance([1, 0], [0, 1])).toBeCloseTo(1, 12);
  });
});
