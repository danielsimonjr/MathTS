# frechetDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/curves.ts)

**Surfaces:** functions export

**Usage**

```ts
frechetDistance(p: readonly Pt[], q: readonly Pt[]): number
```

**See Also:** [`arcLength`](arcLength.md) · [`catmullRom`](catmullRom.md) · [`closestPair`](closestPair.md) · [`curvature`](curvature.md) · [`douglasPeucker`](douglasPeucker.md) · [`hausdorffDistance`](hausdorffDistance.md) · [`minimumEnclosingCircle`](minimumEnclosingCircle.md)
<!-- END GENERATED -->

Discrete Fréchet distance between two polylines.

## Details

- `frechetDistance(p, q)` runs the Eiter–Mannila dynamic program over the vertex pairs, walking both curves in their own order — the "dog on a leash" distance.
- Unlike the Hausdorff distance it respects the traversal order, so a reversed curve generally measures differently.
- Empty inputs throw `frechetDistance: empty curve`.

## Examples

### Basic Examples

```ts
frechetDistance(
  [
    [0, 0],
    [1, 0],
  ],
  [
    [0, 2],
    [1, 2],
  ]
); // => 2
```

Two parallel unit segments two units apart.

### Properties and Relations

Reversing one curve changes the coupling order and the result:

```ts
frechetDistance(
  [
    [0, 0],
    [1, 0],
  ],
  [
    [1, 2],
    [0, 2],
  ]
); // => 2.23606797749979
```

The diagonal coupling of antiparallel walks distances farther than the parallel one.

## See Also

[`hausdorffDistance`](hausdorffDistance.md) drops the traversal order; [`canonicalWarpingDistance`](../../regions/c/canonicalWarpingDistance.md) (regions) aligns series by warping instead.
