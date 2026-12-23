import { describe, it, expect } from 'vitest';
import ref from './parity-1656-oracle/parity-1656-ref.json';
import {
  aasTriangle,
  affineHalfSpace,
  affineSpace,
  annotation,
  annulus,
  asaTriangle,
  boundaryDiscretizeRegion,
  boundaryMeshRegionQ,
  boundedRegionQ,
  canonicalizePolygon,
  canonicalizeRegion,
  circleThrough,
  circumscribedBall,
  circumsphere,
  collinearPoints,
  cone,
  conicHullRegion,
  constantRegionQ,
  convexRegionQ,
  coplanarPoints,
  crossingCount,
  crossingPolygon,
  csgRegion,
  csgRegionQ,
  csgRegionTree,
  cuboid,
  cylinder,
  diskSegment,
  ellipsoid,
  emptyRegion,
  eulerAngles,
  filledTorus,
  fullRegion,
  geometricAssertion,
  geometricSolveValues,
  geometricStep,
  geometricTest,
  geometricTransformation,
  halfPlane,
  hyperplane,
  infinitePlane,
  innerPolygon,
  inscribedBall,
  insphere,
  inverseFunction,
  inverseTransformedRegion,
  linearFractionalTransform,
  type EulerOrderSpec,
} from '../src/index.js';

function matMul3(A: readonly (readonly number[])[], B: readonly (readonly number[])[]): number[][] {
  const out = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      out[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    }
  }
  return out;
}

function rotAxis(axis: string, angle: number): number[][] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  if (axis === 'X') {
    return [
      [1, 0, 0],
      [0, c, -s],
      [0, s, c],
    ];
  }
  if (axis === 'Y') {
    return [
      [c, 0, s],
      [0, 1, 0],
      [-s, 0, c],
    ];
  }
  return [
    [c, -s, 0],
    [s, c, 0],
    [0, 0, 1],
  ];
}

describe('Parity #1656: Region primitives, CSG, predicates, and preimages', () => {
  it('emptyRegion and fullRegion satisfy dimension, measure, bounds, and predicates', () => {
    const emp = emptyRegion(3);
    expect(emp.embeddingDimension).toBe(3);
    expect(emp.regionDimension).toBe(-Infinity);
    expect(emp.measure()).toBe(0);
    expect(emp.bounds()).toEqual([]);
    expect(emp.contains([0, 0, 0])).toBe(false);
    expect(boundedRegionQ(emp)).toBe(true);
    expect(convexRegionQ(emp)).toBe(true);
    expect(constantRegionQ(emp)).toBe(true);
    expect(boundaryMeshRegionQ(emp)).toBe(false);

    const full = fullRegion(2);
    expect(full.embeddingDimension).toBe(2);
    expect(full.regionDimension).toBe(2);
    expect(full.measure()).toBe(Infinity);
    expect(full.bounds()).toEqual([
      [-Infinity, Infinity],
      [-Infinity, Infinity],
    ]);
    expect(full.contains([1e6, -1e6])).toBe(true);
    expect(boundedRegionQ(full)).toBe(false);
    expect(convexRegionQ(full)).toBe(true);

    expect(boundedRegionQ(null)).toBe(false);
    expect(convexRegionQ(42)).toBe(false);
    expect(constantRegionQ('x')).toBe(false);
    expect(boundaryMeshRegionQ({})).toBe(false);
    expect(() => emptyRegion(0)).toThrow(RangeError);
    expect(() => fullRegion(1.5)).toThrow(RangeError);
  });

  it('affineSpace, affineHalfSpace, halfPlane, hyperplane, infinitePlane', () => {
    const line3 = affineSpace([1, 2, 3], [[1, 0, 0]]);
    expect(line3.regionDimension).toBe(1);
    expect(line3.contains([99, 2, 3])).toBe(true);
    expect(line3.contains([99, 2.1, 3])).toBe(false);
    expect(line3.bounds()).toEqual([
      [-Infinity, Infinity],
      [2, 2],
      [3, 3],
    ]);

    const ptSpace = affineSpace([[2, -1]]);
    expect(ptSpace.regionDimension).toBe(0);
    expect(boundedRegionQ(ptSpace)).toBe(true);
    expect(ptSpace.measure()).toBe(1);

    // Wolfram doc 2-D and 5-D AffineHalfSpace examples
    const ahs2 = affineHalfSpace([1, 2], [[1, 1]], [1, 0]);
    expect(ahs2.regionDimension).toBe(2);
    expect(ahs2.contains([1, 2])).toBe(true);
    expect(ahs2.contains([3, 2])).toBe(true);
    expect(ahs2.contains([0, 2])).toBe(false);

    const ahs5 = affineHalfSpace(
      [1, 2, 1, 1, 1],
      [
        [2, 2, 1, 1, 1],
        [0, 0, 1, 2, 3],
      ],
      [1, 1, 1, 1, 1]
    );
    expect(ahs5.embeddingDimension).toBe(5);
    expect(ahs5.regionDimension).toBe(3);
    expect(ahs5.contains([4, 5, 4, 5, 6])).toBe(true); // p + v1 + v2 + w (t=1)
    expect(ahs5.contains([0, 1, 0, 0, 0])).toBe(false); // p - w (t=-1)

    const hp2 = halfPlane(
      [
        [0, 0],
        [1, 0],
      ],
      [0, 1]
    );
    expect(hp2.contains([5, 3])).toBe(true);
    expect(hp2.contains([5, 0])).toBe(true);
    expect(hp2.contains([5, -0.1])).toBe(false);
    expect(hp2.bounds()).toEqual([
      [-Infinity, Infinity],
      [0, Infinity],
    ]);

    const hp3 = halfPlane([0, 0, 2], [1, 0, 0], [0, 1, 0]);
    expect(hp3.embeddingDimension).toBe(3);
    expect(hp3.contains([4, 5, 2])).toBe(true);
    expect(hp3.contains([4, 5, 3])).toBe(false);
    expect(hp3.contains([4, -1, 2])).toBe(false);

    const hplane = hyperplane([0, 0, 2], 6);
    expect(hplane.regionDimension).toBe(2);
    expect(hplane.contains([10, -5, 3])).toBe(true);
    expect(hplane.contains([10, -5, 2.9])).toBe(false);
    expect(hplane.bounds()[2]).toEqual([3, 3]);

    const iplane = infinitePlane([
      [0, 0, 1],
      [1, 0, 1],
      [0, 1, 1],
    ]);
    expect(iplane.contains([7, -9, 1])).toBe(true);
    expect(iplane.contains([7, -9, 1.01])).toBe(false);
    expect(iplane.normal).not.toBeNull();
    expect(Math.abs(iplane.normal![2])).toBeCloseTo(1, 12);
    expect(() =>
      infinitePlane([
        [0, 0, 0],
        [1, 1, 1],
        [2, 2, 2],
      ])
    ).toThrow(RangeError);
  });

  it('annulus and diskSegment match exact Wolfram areas, containment, and bounds', () => {
    const annFull = annulus([1, -2], [1.5, 3.5]);
    expect(annFull.measure()).toBeCloseTo(ref.regions.annulusFullArea, 12);
    expect(convexRegionQ(annFull)).toBe(false);
    expect(annFull.contains([3, -2])).toBe(true);
    expect(annFull.contains([1, -2])).toBe(false);
    expect(annFull.bounds()).toEqual([
      [-2.5, 4.5],
      [-5.5, 1.5],
    ]);

    const annSec = annulus([0, 0], [1.5, 3.5], [Math.PI / 6, (5 * Math.PI) / 6]);
    expect(annSec.measure()).toBeCloseTo(ref.regions.annulusSectorArea, 12);
    expect(annSec.contains([0, 2.5])).toBe(true);
    expect(annSec.contains([0, -2.5])).toBe(false);

    // Wolfram DiskSegment[{0,0}, 2, {0, 3*pi/4}] -> chord-bounded circular segment
    const ds1 = diskSegment([0, 0], 2, [0, (3 * Math.PI) / 4]);
    expect(ds1.measure()).toBeCloseTo(ref.regions.diskSegmentCircleArea, 12);
    expect(convexRegionQ(ds1)).toBe(true);
    expect(ds1.contains([0, 1.9])).toBe(true); // near top of arc
    expect(ds1.contains([0, 0])).toBe(false); // center is outside minor circular segment!

    // Major elliptical DiskSegment (span = 4*pi/3 > pi -> includes center!)
    const ds2 = diskSegment([0, 0], [3, 2], [0, (4 * Math.PI) / 3]);
    expect(ds2.measure()).toBeCloseTo(ref.regions.diskSegmentEllipseArea, 12);
    expect(convexRegionQ(ds2)).toBe(true);
    expect(ds2.contains([0, 0])).toBe(true);
    expect(() => annulus([0, 0], [3, 1])).toThrow(RangeError);
    expect(() => diskSegment([0, 0], -1)).toThrow(RangeError);
  });

  it('cuboid, cylinder, cone, ellipsoid, filledTorus, and conicHullRegion match reference', () => {
    const box = cuboid([1, 2, 3], [4, 6, 8]);
    expect(box.measure()).toBe(60);
    expect(box.contains([2, 3, 5])).toBe(true);
    expect(box.contains([0, 3, 5])).toBe(false);
    expect(box.bounds()).toEqual([
      [1, 4],
      [2, 6],
      [3, 8],
    ]);

    const cyl = cylinder();
    expect(cyl.measure()).toBeCloseTo(ref.regions.cylinderDefaultVol, 12);
    expect(cyl.contains([0.5, 0.5, 0.9])).toBe(true);
    expect(cyl.contains([0.9, 0.9, 0])).toBe(false);

    const cn = cone();
    expect(cn.measure()).toBeCloseTo(ref.regions.coneDefaultVol, 12);
    expect(cn.contains([0, 0, 1])).toBe(true);
    expect(cn.contains([0.4, 0, 0])).toBe(true);
    expect(cn.contains([0.6, 0, 0])).toBe(false); // at z=0, local radius = 0.5

    const ell1 = ellipsoid([1, -1, 2], [2, 3, 5]);
    expect(ell1.measure()).toBeCloseTo(ref.regions.ellipsoidAxesVol, 12);
    expect(ell1.contains([2, 0, 4])).toBe(true);
    expect(ell1.contains([4, -1, 2])).toBe(false);

    const ell2 = ellipsoid([0, 0, 0], ref.regions.ellipsoidSpdMatrix);
    expect(ell2.measure()).toBeCloseTo(ref.regions.ellipsoidSpdVol, 11);
    expect(ell2.contains([0, 0, 0])).toBe(true);
    expect(ell2.bounds()[0][1]).toBeCloseTo(2, 12);

    const torDef = filledTorus();
    expect(torDef.measure()).toBeCloseTo(ref.regions.filledTorusDefaultVol, 12);
    expect(convexRegionQ(torDef)).toBe(false);
    expect(torDef.contains([0.75, 0, 0])).toBe(true);
    expect(torDef.contains([0, 0, 0])).toBe(false);

    const torCustom = filledTorus([1, 2, 3], [2, 5]);
    expect(torCustom.measure()).toBeCloseTo(ref.regions.filledTorusCustomVol, 12);

    const conic = conicHullRegion(
      [0, 0],
      [],
      [
        [1, 0],
        [0, 1],
      ]
    );
    expect(conic.contains([3, 4])).toBe(true);
    expect(conic.contains([-0.1, 4])).toBe(false);
    expect(conic.bounds()).toEqual([
      [0, Infinity],
      [0, Infinity],
    ]);
    expect(convexRegionQ(conic)).toBe(true);
    expect(boundedRegionQ(conic)).toBe(false);
  });

  it('csgRegion, csgRegionQ, csgRegionTree, canonicalizeRegion, and inverseTransformedRegion', () => {
    const b1 = cuboid([0, 0], [2, 2]);
    const b2 = cuboid([1, 1], [3, 3]);
    const uni = csgRegion('Union', [b1, b2]);
    const inter = csgRegion('Intersection', [b1, b2]);
    const diff = csgRegion('Difference', [b1, b2]);
    const sym = csgRegion('SymmetricDifference', [b1, b2]);

    expect(csgRegionQ(uni)).toBe(true);
    expect(csgRegionQ(b1)).toBe(false);
    expect(uni.contains([0.5, 0.5])).toBe(true);
    expect(uni.contains([2.5, 2.5])).toBe(true);
    expect(inter.contains([1.5, 1.5])).toBe(true);
    expect(inter.contains([0.5, 0.5])).toBe(false);
    expect(convexRegionQ(inter)).toBe(true);
    expect(diff.contains([0.5, 0.5])).toBe(true);
    expect(diff.contains([1.5, 1.5])).toBe(false);
    expect(sym.contains([0.5, 0.5])).toBe(true);
    expect(sym.contains([1.5, 1.5])).toBe(false);

    const nested = csgRegion('Union', [uni, emptyRegion(2)]);
    const tree = csgRegionTree(nested);
    expect(tree.op).toBe('Union');
    expect(tree.depth).toBe(2);
    expect(tree.leafCount).toBe(3);

    const canon = canonicalizeRegion(nested);
    expect(csgRegionQ(canon)).toBe(true);
    if (csgRegionQ(canon)) {
      expect(canon.children.length).toBe(2);
    }

    const emptyInter = canonicalizeRegion(csgRegion('Intersection', [b1, emptyRegion(2)]));
    expect(emptyInter.kind).toBe('empty');

    const fullDiskFromAnn = canonicalizeRegion(annulus([0, 0], [0, 3]));
    expect(fullDiskFromAnn.kind).toBe('ball');
    expect(fullDiskFromAnn.measure()).toBeCloseTo(9 * Math.PI, 12);

    const bm = boundaryDiscretizeRegion(b1);
    expect(boundaryMeshRegionQ(bm)).toBe(true);

    // InverseTransformedRegion under affine scaling f(x, y) = (2x, 2y)
    const scale2 = linearFractionalTransform([
      [2, 0, 0],
      [0, 2, 0],
      [0, 0, 1],
    ]);
    const pre = inverseTransformedRegion(cuboid([0, 0], [2, 4]), scale2);
    expect(pre.contains([0.5, 1.5])).toBe(true);
    expect(pre.contains([1.5, 1.5])).toBe(false);
    expect(pre.bounds()).toEqual([
      [0, 1],
      [0, 2],
    ]);
    expect(pre.measure()).toBeCloseTo(2, 12);
    expect(boundedRegionQ(pre)).toBe(true);
    expect(convexRegionQ(pre)).toBe(true);
  });
});

describe('Parity #1656: Triangles, circles, spheres, predicates, polygons, and Euler angles', () => {
  it('aasTriangle and asaTriangle match SymPy/mpmath reference', () => {
    const ta = aasTriangle(ref.triangles.aas.alpha, ref.triangles.aas.beta, ref.triangles.aas.a);
    expect(ta.measure()).toBeCloseTo(ref.triangles.aas.area, 12);
    expect(ta.perimeter).toBeCloseTo(ref.triangles.aas.perimeter, 12);
    for (let i = 0; i < 3; i++) {
      expect(ta.sides[i]).toBeCloseTo(ref.triangles.aas.sides[i], 12);
      expect(ta.angles[i]).toBeCloseTo(ref.triangles.aas.angles[i], 12);
    }

    const ts = asaTriangle(ref.triangles.asa.alpha, ref.triangles.asa.c, ref.triangles.asa.beta);
    expect(ts.measure()).toBeCloseTo(ref.triangles.asa.area, 12);
    expect(ts.perimeter).toBeCloseTo(ref.triangles.asa.perimeter, 12);
    for (let i = 0; i < 3; i++) {
      expect(ts.sides[i]).toBeCloseTo(ref.triangles.asa.sides[i], 12);
    }

    expect(() => aasTriangle(2, 2, 1)).toThrow(RangeError);
    expect(() => asaTriangle(0.5, -1, 0.5)).toThrow(RangeError);
  });

  it('circleThrough, circumscribedBall, circumsphere, inscribedBall, and insphere match SymPy', () => {
    const tri = ref.circlesAndSpheres.triPoints;
    const c = circleThrough(tri);
    expect(c.center[0]).toBeCloseTo(ref.circlesAndSpheres.circumcircle.center[0], 12);
    expect(c.center[1]).toBeCloseTo(ref.circlesAndSpheres.circumcircle.center[1], 12);
    expect(c.radius).toBeCloseTo(ref.circlesAndSpheres.circumcircle.radius, 12);
    expect(c.measure()).toBeCloseTo(2 * Math.PI * ref.circlesAndSpheres.circumcircle.radius, 12);

    const cb2 = circumscribedBall(tri);
    expect(cb2.radius).toBeCloseTo(ref.circlesAndSpheres.circumcircle.radius, 12);
    const ib2 = inscribedBall(tri);
    expect(ib2.center[0]).toBeCloseTo(ref.circlesAndSpheres.incircle.center[0], 12);
    expect(ib2.center[1]).toBeCloseTo(ref.circlesAndSpheres.incircle.center[1], 12);
    expect(ib2.radius).toBeCloseTo(ref.circlesAndSpheres.incircle.radius, 12);

    const tet = ref.circlesAndSpheres.tetPoints;
    const cs3 = circumsphere(tet);
    const cb3 = circumscribedBall(tet);
    for (let i = 0; i < 3; i++) {
      expect(cs3.center[i]).toBeCloseTo(ref.circlesAndSpheres.circumsphere.center[i], 12);
      expect(cb3.center[i]).toBeCloseTo(ref.circlesAndSpheres.circumsphere.center[i], 12);
    }
    expect(cs3.radius).toBeCloseTo(ref.circlesAndSpheres.circumsphere.radius, 12);
    expect(cb3.radius).toBeCloseTo(ref.circlesAndSpheres.circumsphere.radius, 12);

    const is3 = insphere(tet);
    const ib3 = inscribedBall(tet);
    for (let i = 0; i < 3; i++) {
      expect(is3.center[i]).toBeCloseTo(ref.circlesAndSpheres.insphere.center[i], 12);
      expect(ib3.center[i]).toBeCloseTo(ref.circlesAndSpheres.insphere.center[i], 12);
    }
    expect(is3.radius).toBeCloseTo(ref.circlesAndSpheres.insphere.radius, 12);
    expect(ib3.radius).toBeCloseTo(ref.circlesAndSpheres.insphere.radius, 12);

    expect(() =>
      circleThrough([
        [0, 0],
        [1, 1],
        [2, 2],
      ])
    ).toThrow(RangeError);
  });

  it('collinearPoints, coplanarPoints, crossingCount, crossingPolygon, innerPolygon, canonicalizePolygon', () => {
    expect(
      collinearPoints([
        [0, 0],
        [1, 2],
        [3, 6],
      ])
    ).toBe(true);
    expect(
      collinearPoints([
        [0, 0],
        [1, 2],
        [3, 7],
      ])
    ).toBe(false);
    expect(
      collinearPoints([
        [0, 0, 0],
        [1, 2, 3],
        [2, 4, 6],
      ])
    ).toBe(true);

    expect(
      coplanarPoints([
        [0, 0, 1],
        [1, 0, 1],
        [0, 1, 1],
        [5, -3, 1],
      ])
    ).toBe(true);
    expect(
      coplanarPoints([
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ])
    ).toBe(false);

    const sq = [
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
    ];
    expect(crossingCount(sq, [1, 1])).toBe(1);
    expect(crossingCount(sq, [5, 5])).toBe(0);

    // Pentagram {5/2} star: crossingPolygon even-odd area vs mpmath exact closed form
    const pent = crossingPolygon(ref.polygons.pentagramVerts);
    expect(pent.fillRule).toBe('evenodd');
    expect(pent.contains([0, 0])).toBe(false); // center has crossing count 2 (even -> outside!)
    expect(pent.measure()).toBeCloseTo(ref.polygons.pentagramEvenOddArea, 10);

    // Non-convex star polygon kernel via innerPolygon
    const star10: [number, number][] = [];
    for (let k = 0; k < 10; k++) {
      const ang = (k * Math.PI) / 5;
      const r = k % 2 === 0 ? 1 : Math.cos((2 * Math.PI) / 5) / Math.cos(Math.PI / 5);
      star10.push([r * Math.cos(ang), r * Math.sin(ang)]);
    }
    const kernel = innerPolygon(star10);
    expect(kernel.measure()).toBeCloseTo(ref.polygons.pentagramInnerArea, 10);

    // canonicalizePolygon removes duplicate and collinear vertices and enforces CCW
    const messy = [
      [0, 0],
      [0, 2],
      [1, 2], // collinear midpoint
      [2, 2],
      [2, 2], // duplicate
      [2, 0],
    ];
    const canon = canonicalizePolygon(messy);
    expect(canon.vertices.length).toBe(4);
    expect(canon.measure()).toBeCloseTo(4, 12);
  });

  it('eulerAngles reconstructs all 12 intrinsic Euler / Tait-Bryan orders vs SciPy Rotation', () => {
    for (const tc of ref.eulerAngles) {
      const order = tc.order as EulerOrderSpec;
      const [a, b, c] = eulerAngles(tc.matrix, order);
      const Rrec = matMul3(
        matMul3(rotAxis(tc.order[0], a), rotAxis(tc.order[1], b)),
        rotAxis(tc.order[2], c)
      );
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          expect(Rrec[i][j]).toBeCloseTo(tc.matrix[i][j], 11);
        }
      }
    }
    // Default order is ZXZ ([3, 1, 3])
    const zxz = ref.eulerAngles.find((t) => t.order === 'ZXZ')!;
    const [a0, b0, c0] = eulerAngles(zxz.matrix);
    expect(a0).toBeCloseTo(zxz.angles[0], 11);
    expect(b0).toBeCloseTo(zxz.angles[1], 11);
    expect(c0).toBeCloseTo(zxz.angles[2], 11);
  });
});

describe('Parity #1656: LinearFractionalTransform, InverseFunction, scenes, and GeometricTransformation', () => {
  it('linearFractionalTransform forward, inverse, and compose match SymPy', () => {
    const lft = linearFractionalTransform(ref.transforms.lftM2);
    const img = lft.apply(ref.transforms.lftPt2);
    expect(img[0]).toBeCloseTo(ref.transforms.lftImg2[0], 12);
    expect(img[1]).toBeCloseTo(ref.transforms.lftImg2[1], 12);

    const inv = lft.inverse();
    const back = inv.apply(img);
    expect(back[0]).toBeCloseTo(ref.transforms.lftPt2[0], 12);
    expect(back[1]).toBeCloseTo(ref.transforms.lftPt2[1], 12);

    const id = lft.compose(inv);
    const idPt = id.apply([3.2, -1.7]);
    expect(idPt[0]).toBeCloseTo(3.2, 12);
    expect(idPt[1]).toBeCloseTo(-1.7, 12);

    // 1-D Möbius block form (a*x + b) / (c*x + d)
    const mob = linearFractionalTransform({ a: 2, b: 3, c: 1, d: 4 });
    expect(mob.apply(5)).toBeCloseTo((2 * 5 + 3) / (1 * 5 + 4), 12);
    expect(mob.inverse().apply(mob.apply(5))).toBeCloseTo(5, 12);
  });

  it('inverseFunction handles both LinearFractionalTransform and scalar numeric functions', () => {
    const mob = linearFractionalTransform([
      [3, -1],
      [2, 5],
    ]);
    const mobInv = inverseFunction(mob);
    expect(mobInv.apply(mob.apply(2.5))).toBeCloseTo(2.5, 12);

    const invCubic = inverseFunction((x: number) => x * x * x + x);
    expect(invCubic(5)).toBeCloseTo(ref.transforms.invCubic5, 11);

    const invKepler = inverseFunction((x: number) => x + 0.5 * Math.sin(x), { domain: [-2, 2] });
    expect(invKepler(1)).toBeCloseTo(ref.transforms.invKepler1, 11);

    expect(Number.isNaN(invCubic(NaN))).toBe(true);
    expect(() => invCubic(Infinity)).toThrow(RangeError);
  });

  it('annotation, geometricAssertion, geometricTest, geometricStep, geometricSolveValues, geometricTransformation', () => {
    const ann = annotation(cuboid([0, 0], [1, 1]), { color: 'blue', id: 7 }, 'style');
    expect(ann._type).toBe('Annotation');
    expect(ann.data).toEqual({ color: 'blue', id: 7 });
    expect(ann.name).toBe('style');

    const eqTri = [
      [0, 0],
      [2, 0],
      [1, Math.sqrt(3)],
    ];
    const aEq = geometricAssertion(eqTri, 'Equilateral');
    expect(aEq.check()).toBe(true);
    expect(geometricTest(aEq)).toBe(true);
    expect(geometricTest(eqTri, 'Isosceles')).toBe(true);
    expect(
      geometricTest(
        [
          [0, 0],
          [3, 0],
          [0, 4],
        ],
        'RightAngled'
      )
    ).toBe(true);
    expect(
      geometricTest(
        [
          [0, 0],
          [2, 0],
          [2, 2],
          [0, 2],
        ],
        'Regular'
      )
    ).toBe(true);
    expect(
      geometricTest(
        [
          [0, 0],
          [2, 0],
          [2, 2],
          [0, 2],
        ],
        'Counterclockwise'
      )
    ).toBe(true);
    expect(
      geometricTest(
        [
          [0, 0],
          [0, 2],
          [2, 2],
          [2, 0],
        ],
        'Clockwise'
      )
    ).toBe(true);
    expect(
      geometricTest(
        [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
        'Concyclic'
      )
    ).toBe(true);
    expect(
      geometricTest(
        [
          [
            [0, 0],
            [2, 2],
          ],
          [
            [0, 2],
            [2, 0],
          ],
          [
            [1, -1],
            [1, 5],
          ],
        ],
        'Concurrent'
      )
    ).toBe(true);
    expect(
      geometricTest(
        [
          [
            [0, 0],
            [2, 0],
          ],
          [
            [0, 3],
            [4, 3],
          ],
        ],
        'Parallel'
      )
    ).toBe(true);
    expect(
      geometricTest(
        [
          [
            [0, 0],
            [2, 0],
          ],
          [
            [0, 0],
            [0, 5],
          ],
        ],
        'Perpendicular'
      )
    ).toBe(true);
    expect(
      geometricTest(
        [
          [
            [0, 0],
            [3, 0],
            [0, 4],
          ],
          [
            [10, 10],
            [16, 10],
            [10, 18],
          ],
        ],
        'Similar'
      )
    ).toBe(true);
    expect(geometricTest([[1, 1], cuboid([0, 0], [2, 2])], 'Inside')).toBe(true);

    // GeometricStep: Euler line theorem (circumcenter O, centroid G, orthocenter H are collinear!)
    const s0 = {
      points: {
        A: [0, 0],
        B: [6, 0],
        C: [2, 4],
      },
    };
    const s1 = geometricStep(
      s0,
      { type: 'circumcenter', output: 'O', from: ['A', 'B', 'C'] },
      'circumcenter'
    ).apply();
    const s2 = geometricStep(
      s1,
      { type: 'centroid', output: 'G', from: ['A', 'B', 'C'] },
      'centroid'
    ).apply();
    const s3 = geometricStep(
      s2,
      { type: 'orthocenter', output: 'H', from: ['A', 'B', 'C'] },
      'orthocenter'
    ).apply();
    expect(geometricTest(s3, geometricAssertion(['O', 'G', 'H'], 'Collinear'))).toBe(true);

    // GeometricSolveValues: find C = [x, y] with dist(C, A)=5, dist(C, B)=5, y > 0
    const solvedC = geometricSolveValues((pts) => pts.C, {
      known: { A: [0, 0], B: [6, 0] },
      unknowns: { C: [3, 2] },
      constraints: [
        (pts) => Math.hypot(pts.C[0] - pts.A[0], pts.C[1] - pts.A[1]) - 5,
        (pts) => Math.hypot(pts.C[0] - pts.B[0], pts.C[1] - pts.B[1]) - 5,
      ],
    });
    expect(solvedC[0]).toBeCloseTo(ref.transforms.solveCircleIntersection[0], 10);
    expect(solvedC[1]).toBeCloseTo(ref.transforms.solveCircleIntersection[1], 10);

    // GeometricTransformation on points and regions
    const rot90 = [
      [0, -1],
      [1, 0],
    ];
    const pRot = geometricTransformation([3, 4], rot90);
    expect(pRot[0]).toBeCloseTo(-4, 12);
    expect(pRot[1]).toBeCloseTo(3, 12);

    const shiftedBox = geometricTransformation(cuboid([0, 0], [2, 3]), {
      matrix: [
        [2, 0],
        [0, 3],
      ],
      translation: [1, -1],
    });
    expect(shiftedBox.measure()).toBeCloseTo(36, 12);
    expect(shiftedBox.contains([3, 4])).toBe(true);
    expect(shiftedBox.contains([0, 0])).toBe(false);
    expect(shiftedBox.bounds()).toEqual([
      [1, 5],
      [-1, 8],
    ]);
  });
});
