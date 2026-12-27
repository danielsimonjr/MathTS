# @danielsimonjr/mathts-geometry

## 0.3.1

### Patch Changes

- Updated dependencies [cf88ea3]
  - @danielsimonjr/mathts-parallel@0.15.0
  - @danielsimonjr/mathts-matrix@0.16.3

## 0.3.0

### Minor Changes

- 7655496: Implement computational geometry and regions parity batch #1658 (26 Mathematica functions): surface and solid primitives (`sphere`, `sphericalShell`, `tetrahedron`, `torus`, `tube`), triangle construction and centers (`sssTriangle`, `triangleCenter`), exact winding numbers and winding-rule polygons (`windingCount`, `windingPolygon`), region predicates (`solidRegionQ`, `spatialObservationRegionQ`), mesh smoothing, triangulation, subdivision, truncation, and uniform polyhedra (`smoothMesh`, `triangulateMesh`, `subdivisionRegion`, `truncatedPolyhedron`, `uniformPolyhedron`), boolean and Euclidean distances (`squaredEuclideanDistance`, `sokalSneathDissimilarity`, `yuleDissimilarity`), homogeneous transforms (`transformationFunction`, `transformationMatrix`), spatial point filtering and boundary correction (`spatialPointSelect`, `spatialBoundaryCorrection`), unconstrained parameter descriptors (`unconstrainedParameters`), and offline geodesic/circuity travel estimates (`travelDistance`, `travelTime`).
- 7e29a12: Add N-D computational geometry (`ConvexHull`, `convhulln`, `Delaunay`, `delaunayn`, `Voronoi`, `voronoin`, `KDTree`, `cKDTree`, `BrayCurtisDistance`, `CanberraDistance`, `CorrelationDistance`, `CosineDistance`), 3-D/affine transforms (`Rotation`, `RigidTransform`, `AffineTransform`, `ScalingTransform`, `TranslationTransform`), MATLAB `Triangulation` / `AlphaShape` / `Polyshape` APIs, and Mathematica `Region` / Platonic solid / seeded random point / geometric scene APIs (#1655).
- 134ff20: Computational geometry and regions, part 3/4 (#1657): mesh cell queries, annotations, refinement and repair; region relations, moments, offsets, curvature, fits, conversions and shortest paths; polygon and polyhedron structure; random polygons and polyhedra; fractal meshes and space-filling curves; reflection, shear and rescaling transforms; `RotationSpline`; more `RigidTransform` conversions; `NeedlemanWunschSimilarity`, `PointDensityFunction` and `PointStatisticFunction`. `RigidTransform.from_matrix` now rejects a last row other than `[0, 0, 0, 1]`.
- a7b03ba: Add Mathcad graphing and plot data helpers (#1713): `polar` plots (SVG and TikZ), `createMesh` and `createSpace` 3-D generators (with `Unit` support and direct `surface`/`curve3d` integration), and the six coordinate converters (`pol2xy`, `xy2pol`, `cyl2xyz`, `xyz2cyl`, `sph2xyz`, `xyz2sph`).
- 7655496: Implement computational geometry and regions parity batch #1656 (90 Mathematica functions): region primitives (`emptyRegion`, `fullRegion`, `affineSpace`, `affineHalfSpace`, `halfPlane`, `hyperplane`, `infinitePlane`, `annulus`, `diskSegment`, `cuboid`, `cylinder`, `cone`, `ellipsoid`, `filledTorus`, `conicHullRegion`), CSG Boolean regions & predicates (`csgRegion`, `csgRegionQ`, `csgRegionTree`, `boundedRegionQ`, `constantRegionQ`, `convexRegionQ`, `boundaryMeshRegionQ`, `canonicalizeRegion`, `inverseTransformedRegion`), triangles/spheres/polygons/rotations (`aasTriangle`, `asaTriangle`, `circleThrough`, `circumscribedBall`, `circumsphere`, `inscribedBall`, `insphere`, `collinearPoints`, `coplanarPoints`, `crossingCount`, `crossingPolygon`, `innerPolygon`, `canonicalizePolygon`, `eulerAngles`), meshes & polyhedra (`adjacentMeshCells`, `arrayMesh`, `boundaryMesh`, `boundaryDiscretizeRegion`, `discretizeRegion`, `concaveHullMesh`, `connectedMeshComponents`, `dimensionalMeshComponents`, `eulerCharacteristic`, `findMeshDefects`, `gradientFittedMesh`, `convexPolyhedronQ`, `canonicalizePolyhedron`, `dualPolyhedron`, `augmentedPolyhedron`, `beveledPolyhedron`, `innerPolyhedron`), fractals & curve reconstruction (`cantorMesh`, `hilbertCurve`, `kochCurve`, `findCurvePath`), distances & morphology (`binaryDistance`, `damerauLevenshteinDistance`, `diceDissimilarity`, `jaccardDissimilarity`, `featureDistance`, `canonicalWarpingDistance`, `distanceTransform`, `geodesicDilation`, `geodesicErosion`, `geodesicOpening`, `geodesicClosing`, `geometricMeanFilter`), geodesy & spherical astronomy (`geoPosition`, `latitude`, `longitude`, `latitudeLongitude`, `geoBounds`, `geoBoundingBox`, `geoDirection`, `geoDisplacement`, `geoDestination`, `astroPosition`, `astroAngularSeparation`), and projective/geometric scene transforms (`linearFractionalTransform`, `inverseFunction`, `annotation`, `geometricAssertion`, `geometricTest`, `geometricStep`, `geometricSolveValues`, `geometricTransformation`).

### Patch Changes

- Updated dependencies [3ba73ff]
- Updated dependencies [7e29a12]
- Updated dependencies [f1eaf4b]
- Updated dependencies [7e29a12]
- Updated dependencies [9956377]
- Updated dependencies [b6c1673]
- Updated dependencies [8086028]
- Updated dependencies [903097d]
- Updated dependencies [3daae79]
- Updated dependencies [903097d]
- Updated dependencies [903097d]
- Updated dependencies [0e06193]
- Updated dependencies [134ff20]
- Updated dependencies [a18eac6]
- Updated dependencies [9956377]
- Updated dependencies [829878a]
- Updated dependencies [23e73b6]
- Updated dependencies [9956377]
- Updated dependencies [a18eac6]
- Updated dependencies [3daae79]
- Updated dependencies [a18eac6]
- Updated dependencies [cd764a6]
- Updated dependencies [7655496]
- Updated dependencies [a18eac6]
- Updated dependencies [9956377]
- Updated dependencies [b6c1673]
- Updated dependencies [cf3396a]
- Updated dependencies [9956377]
- Updated dependencies [9956377]
  - @danielsimonjr/mathts-matrix@0.16.0
  - @danielsimonjr/mathts-core@0.33.0
  - @danielsimonjr/mathts-trigonometry@0.3.0
  - @danielsimonjr/mathts-parallel@0.14.0

## 0.2.1

### Patch Changes

- 525734a: Expose numerical kernels at `@danielsimonjr/mathts-core/special`. Statistics now owns distributions, probability, inference and regression. Functions re-exports the same APIs. Statistics no longer requires functions as a peer.
- 50d2ca4: Units fed to numeric routines (linearInterp, cubicSpline, romberg, quad, nintegrate, findRoot, curvefit, norm) now work with Unit inputs and return quantities with the right units, and log of a dimensioned Unit throws a clear DimensionError (#1603).
- Updated dependencies [168eddb]
- Updated dependencies [c1d3ed6]
- Updated dependencies [525734a]
- Updated dependencies [be27f48]
- Updated dependencies [c67bc98]
- Updated dependencies [c833fdf]
- Updated dependencies [50d2ca4]
  - @danielsimonjr/mathts-matrix@0.15.0
  - @danielsimonjr/mathts-core@0.32.0
  - @danielsimonjr/mathts-parallel@0.13.0
  - @danielsimonjr/mathts-trigonometry@0.2.6

## 0.2.0

### Minor Changes

- cdd3eaa: Extract native geometry into a standalone package. Keep the functions exports and mathjs geometry behavior.

### Patch Changes

- 0101773: ComputePool: parallelConv, distanceMatrix, parallelStatProd, mean, std, min and max read their own DEFAULT_THRESHOLD_BY_OP entries; DispatchOptions accepts a per-call taskTimeout that reaches every worker task; a timed-out worker is killed after 1,000 ms instead of after the idle timeout. Correct stale source comments in the Bessel kernels and DualTensor.mul (Closes #2678, Closes #2679).
- Updated dependencies [1db8f5a]
- Updated dependencies [1620594]
- Updated dependencies [b5c3a08]
- Updated dependencies [98ee4a0]
- Updated dependencies [81a0d18]
- Updated dependencies [f712d08]
- Updated dependencies [0c31994]
- Updated dependencies [37dd8a8]
- Updated dependencies [2355d55]
- Updated dependencies [06c0267]
- Updated dependencies [8e10287]
- Updated dependencies [74b1ee6]
- Updated dependencies [41819c8]
- Updated dependencies [80b5234]
- Updated dependencies [c6d0432]
- Updated dependencies [7f076f4]
- Updated dependencies [06d6041]
- Updated dependencies [8720bd9]
- Updated dependencies [432a0b0]
- Updated dependencies [0101773]
- Updated dependencies [b03622e]
- Updated dependencies [c77aae6]
- Updated dependencies [faf8abb]
- Updated dependencies [01620eb]
- Updated dependencies [70fab7b]
- Updated dependencies [bfa8c78]
- Updated dependencies [c102550]
- Updated dependencies [2d841de]
- Updated dependencies [e6f5401]
- Updated dependencies [3f14de9]
- Updated dependencies [6aaf0dc]
- Updated dependencies [b425364]
- Updated dependencies [ff586ee]
- Updated dependencies [b03622e]
- Updated dependencies [59a9656]
- Updated dependencies [e01bb6f]
- Updated dependencies [81a0d18]
- Updated dependencies [957933f]
- Updated dependencies [2d841de]
- Updated dependencies [84a82cb]
- Updated dependencies [6321c2e]
  - @danielsimonjr/mathts-core@0.31.0
  - @danielsimonjr/mathts-matrix@0.14.0
  - @danielsimonjr/mathts-parallel@0.12.3
  - @danielsimonjr/mathts-trigonometry@0.2.5
