# @danielsimonjr/mathts-geometry API Reference

Geometry, spatial queries and transforms for MathTS.

geometry depends on core, matrix, parallel and trigonometry. It owns the native geometry kernels: distances, hulls, tessellations, polygon predicates, intersections, spatial queries, curves, and transforms including quaternions (geometry/src/transforms/quaternion.ts). functions, compat and the native statistics kernels (`@danielsimonjr/mathts-statistics/kernels`) depend on it.

- **Package:** `@danielsimonjr/mathts-geometry` 0.1.0
- **Directory:** `geometry/`
- **Dependencies:** `mathts-core`, `mathts-matrix`, `mathts-parallel`, `mathts-trigonometry`
- **Entry points:** `.`, `./internal`, `./package.json`

## Installation

```bash
npm install @danielsimonjr/mathts-geometry
```

## Exports

122 exported names, read from the built entry of this package.

### function (120)

`alphaShape`, `angle2D`, `angle3D`, `arcLength`, `area`, `barycentricCoordinates`, `boundingBox`, `catmullRom`, `centroid`, `chebyshevDistance`, `closestPair`, `convexHull`, `convexHull2D`, `convexHull3D`, `coordinateTransform`, `cross3D`, `curvature`, `delaunay`, `delaunayTriangulation`, `distance2D`, `distance3D`, `distanceMatrix`, `distanceND`, `distancePointToLine2D`, `dot3D`, `douglasPeucker`, `earClipping`, `eigSym3`, `frechetDistance`, `frustumContainsPoint`, `frustumFromMatrix`, `frustumIntersectsAabb`, `frustumIntersectsSphere`, `halfspaceIntersection`, `hausdorffDistance`, `haversine`, `inCircle`, `intersectLines2D`, `intersectSegments2D`, `kdTree`, `kdTreeKNN`, `kdTreeNearest`, `kdTreeRadius`, `manhattanDistance`, `massProperties`, `mat3Inverse`, `mat3MulVec`, `mat3Multiply`, `mat3ToQuat`, `mat3Transpose`, `mat4Compose`, `mat4Decompose`, `mat4Determinant`, `mat4Invert`, `mat4LookAt`, `mat4Multiply`, `mat4Orthographic`, `mat4Perspective`, `minimumEnclosingCircle`, `minkowskiDistance`, `minkowskiSum`, `nearestNeighbor`, `orient2D`, `orient3D`, `parallelAxis`, `pointInPolygon`, `pointInTriangle`, `polygonArea`, `polygonClip`, `polygonIsConvex`, `polygonPerimeter`, `procrustes`, `projectVector`, `quatConjugate`, `quatIntegrate`, `quatMultiply`, `quatNormalize`, `quatRotate`, `quaternionConjugate`, `quaternionExp`, `quaternionFromAxisAngle`, `quaternionFromEuler`, `quaternionFromRotationMatrix`, `quaternionInverse`, `quaternionLog`, `quaternionMultiply`, `quaternionNormalize`, `quaternionPow`, `quaternionRotate`, `quaternionSlerp`, `quaternionToAxisAngle`, `quaternionToEuler`, `quaternionToRotationMatrix`, `rayPlaneIntersect`, `rayTriangleIntersect`, `reflectVector`, `rotateTensor`, `rotateVector2D`, `rotateVector3D`, `segmentSegmentClosest`, `slerp`, `sphericalVoronoi`, `triangleArea`, `vec2Add`, `vec2Dot`, `vec2Length`, `vec2Normalize`, `vec2Scale`, `vec2ScaleAndAdd`, `vec2Sub`, `vec3Add`, `vec3Cross`, `vec3Dot`, `vec3Length`, `vec3Normalize`, `vec3Scale`, `vec3ScaleAndAdd`, `vec3Sub`, `voronoi`, `voronoiDiagram`

### number (1)

`EARTH_RADIUS_KM`

### object (1)

`MASS_PROPERTY_SHAPES`

## Exports of `./internal`

22 exported names, read from the built entry of this package.

### function (22)

`binaryVectorTransform`, `checkFiniteLimits`, `circumcircle`, `createDistance`, `createIntersect`, `createIntersection2d`, `createIntersection3d`, `createSelectedIntersect`, `mapPairwiseDistances`, `matrixResult`, `matrixVector`, `nativeMatrixRows`, `optionalVectorTransform`, `orderedEuclideanDistance`, `pointLineCrossNormSquared`, `pointLineDistance2d`, `quad`, `quadValue`, `rankNearest`, `signalVectorFunction`, `unaryVectorTransform`, `vectorResult`

## See also

- [geometry/README.md](../../geometry/README.md) — package README
- [API index](./README.md)
