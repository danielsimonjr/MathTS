# MathTS topology

Use finite simplicial complexes to compare spaces over the integers, rationals
or a prime field. A facet is an array of distinct nonnegative integer labels.
Faces are oriented by increasing vertex order. The empty face is implicit.
The closure includes all nonempty subfaces and removes duplicate facets.

```ts node
import {
  classifySurface,
  projectivePlaneComplex,
  simplicialHomology,
  ripsFiltration,
  persistenceBarcode,
} from '@danielsimonjr/mathts-topology';

const plane = projectivePlaneComplex();
classifySurface(plane); // { orientable: false, boundaryComponents: 0, genus: 1 }
simplicialHomology(plane)[1]; // { freeRank: 0, torsion: [2n] }
simplicialHomology(plane, 2)[1]; // { freeRank: 1, torsion: [] }
const cloud = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
const bars = persistenceBarcode(ripsFiltration(cloud, 2), 3);
bars.filter((b) => b.dimension === 1); // [{ dimension: 1, birth: 1, death: Math.SQRT2 }]
```

## Chains and surfaces

The columns of a boundary matrix index faces in its degree. Rows index
faces in the degree below. Dropping a subcomplex gives relative chains.
The first map has no rows. The implementation checks that consecutive
maps compose to zero over the chosen coefficients. Smith invariant factors
give integral torsion. A diagonal entry divisible by the field characteristic
contributes zero to the rank in that field. Cohomology uses the dual matrices.

`classifySurface` accepts connected triangulated surfaces with or without
boundary. It checks edge incidences and vertex links before transporting
orientations across edges. Nonorientable genus counts crosscaps.
`fundamentalPresentation` contracts a spanning tree and eliminates
generators using short relations. A presentation is not a decision
procedure for comparing groups.

## Limits and reference data

- Complexes have at most 16,384 nonempty faces and 14 vertices per face.
  Dense boundary matrices accept ranks up to 128 in each degree.
  `simplicialHomology` applies this cap after cancellation.
  Barycentric subdivision can reach the face limit quickly.
- Rips filtration values are Euclidean diameters computed with binary64
  coordinates. The limits are 256 points, 1,024 coordinates and 2,048
  simplices. Choose a maximum dimension one above the homology degree
  of interest so higher faces can kill cycles.
- The persistence reducer accepts prime coefficients up to 65,521 and at
  most ten million coefficient updates. It omits zero-length intervals.
  Death at infinity means the class survived the supplied filtration.
- The square fixture uses GUDHI 3.11.0 with
  `RipsComplex(points=cloud).create_simplex_tree(max_dimension=2)` and
  `persistence(homology_coeff_field=p, persistence_dim_max=True)` for
  p equal to 2 and 3. The unfilled tetrahedron boundary accounts for
  the surviving degree-two class in this truncated filtration.

### Reduction before Smith decomposition

`simplicialHomology` builds sparse boundaries and cancels unit pivots
in rows or columns containing one or two entries, all equal to ±1.
For a pivot p the remaining matrix changes by subtracting the outer
product of the remaining column and row times p. This splits off a
two-term summand with differential ±1, so it preserves homology over
all supported coefficients. The same procedure applies after quotienting
by a subcomplex. The output keeps the original degree range.

A cancellation cannot increase the number of nonzero entries. Reduction
stops when no eligible pivot remains or the next cancellation would exceed
two million coefficient updates. The remaining ranks must fit the 128
limit of `integerModuleMap`. There is no guarantee that a complex will
shrink enough. `simplicialChains` and induced maps retain the original
bases and apply the cap before reduction.

Run `bun topology/tools/chain-reduction.ts` from the repository root to
compare the two paths. These are median milliseconds from five runs
after one warmup on a shared Linux x64 host with Bun 1.4.2. Both paths
include chain construction and exact homology. Timings vary with load.

| Complex          | Original ranks | Final ranks | Dense ms   | With cancellation ms |
| ---------------- | -------------- | ----------- | ---------- | -------------------- |
| 32-edge cycle    | 32/32          | 1/1         | 10.95      | 1.20                 |
| 64-edge cycle    | 64/64          | 1/1         | 35.08      | 0.84                 |
| 128-edge cycle   | 128/128        | 1/1         | 71.43      | 0.69                 |
| 4,096-edge cycle | 4096/4096      | 1/1         | over limit | 68.04                |
| Projective plane | 6/15/10        | 1/1/1       | 0.69       | 0.13                 |
| One subdivision  | 31/90/60       | 1/1/1       | 79.78      | 0.68                 |
| Two subdivisions | 181/540/360    | 1/1/1       | over limit | 18.21                |

## Maps and cubical data

`inducedHomologyMap` pushes a simplicial map forward and
`inducedCohomologyMap` pulls it back. Each accepts the source, target,
a function on vertex labels and a nonnegative degree. Every simplex must
map to a simplex, possibly of lower dimension. The matrix acts on column
vectors of integral generators. In the source and target orders, zero
denotes an infinite cyclic generator. Positive orders are Smith factors.
Output coordinates in finite factors are reduced modulo their orders.

```ts node
import {
  sphereComplex,
  inducedHomologyMap,
  cubicalComplex,
  cubicalChains,
  chainHomology,
} from '@danielsimonjr/mathts-topology';

const circle = sphereComplex(1);
inducedHomologyMap(circle, circle, (x) => 2 - x, 1).matrix; // [[-1n]]
const pixels = cubicalComplex([
  [0, 0],
  [1, 0],
  [3, 0],
]);
chainHomology(cubicalChains(pixels))[0].freeRank; // 2
```

Give the lower corners of closed unit pixels or voxels as integer pairs
or triples. Pixels sharing a single corner are connected. A cell extends
along the listed coordinate axes from its origin. The complex admits at
most 16,384 supplied cells and 16,384 distinct faces of all dimensions.
The rank limit of 128 per degree applies when building the chains.

## Triangulated three-manifolds

`pairedTriangulation` accepts two pairings per tetrahedron, up to 64
tetrahedra numbered from zero. Each entry `[a,i,b,p]` maps the face
opposite corner i of tetrahedron a onto the face opposite corner p[i]
of tetrahedron b by the permutation p of 0, 1, 2, 3. List each pair once.
Multiple faces in one tetrahedron can identify with each other.

The construction checks connectivity, two-sided face pairing and absence
of reversed edge identifications. Each corner contributes a triangle to
a vertex link. The directions of identified edges form the link vertices,
each with one cyclic fan. The resulting connected closed surfaces must
all have Euler characteristic two. The output includes integral chains,
link counts and orientation signs, or null signs for a nonorientable space.
The flag `branched` records whether every identification preserves local
face order. Edge numbers follow 01, 02, 03, 12, 13, 23 in each tetrahedron.

```ts node
import {
  lensSpaceHomology,
  lensSpacesHomeomorphic,
  lensSpaceTriangulation,
  poincareSphere,
} from '@danielsimonjr/mathts-topology';

lensSpaceHomology(7, 2)[1].torsion; // [7n]
lensSpacesHomeomorphic(7, 2, 3); // true
lensSpacesHomeomorphic(7, 2, 3, true); // false
lensSpaceTriangulation(7, 2).edges.length; // 7
poincareSphere().vertexLinks.length; // 1
```

Use coprime safe integers p and q with p nonnegative. A positive p gives
a quotient of the join of two subdivided circles by simultaneous rotations
of 1 and q steps. Its p tetrahedra are branched. The homology formula and
homeomorphism test work beyond the triangulation limit. The oriented test
requires q′ congruent to q or its inverse modulo p. The unoriented test
also allows their negatives. The special case L(0,±1) is S² × S¹.

The Poincaré homology sphere and S² × S¹ fixtures use Regina 7.4
`Example3.poincare()` and `Example3.s2xs1()`, with isomorphism signatures
`fvPQcdecedekrsnrs` and `cMcabbjaj`. The tests also reject the nonspherical
vertex link of the figure-eight knot complement.

## Planar alpha complexes and diagram distances

`alphaFiltration(points)` uses MathTS geometry's planar Delaunay
triangulation. Filtration values are **squared radii**. Each edge with
an empty open diameter disk appears at one quarter of its squared length.
Other edges enter with the earliest incident triangle. Collinear points
connect in line order. Use at most 256 distinct finite pairs. Geometry
uses binary64 predicates. Nearly degenerate clouds can give unstable ties
or fail hull checks, and unrepresentable positive radii throw.

```ts node
import {
  alphaFiltration,
  persistenceBarcode,
  diagramBottleneckDistance,
  diagramWassersteinDistance,
} from '@danielsimonjr/mathts-topology';

const filtration = alphaFiltration([
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]);
const holes = persistenceBarcode(filtration, 3).filter((bar) => bar.dimension === 1);
diagramBottleneckDistance(holes, []); // 0.125
diagramWassersteinDistance(holes, [], 2); // 0.125
```

Distances use the maximum norm on birth-death pairs and accept up to
128 bars combined. Degrees must match. A finite bar can instead match
the diagonal at half its lifetime. Essential classes pair only with
essential classes, giving infinite distance if their counts differ by
degree. Bottleneck distance searches the finite cost thresholds for a
perfect matching. Wasserstein distance minimizes the sum of powered
costs with the Hungarian algorithm and takes its corresponding root.
The order defaults to two and must lie in [1, 16].

The tests match GUDHI 3.13.0 `AlphaComplex` and persistence over the
field of three elements, `bottleneck_distance` with zero error, and
`wasserstein_distance` with infinite internal norm at orders 1, 2 and 3.
