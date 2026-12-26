# minimumEnclosingCircle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/curves.ts)

**Surfaces:** functions export

**Usage**

```ts
minimumEnclosingCircle(points: readonly Pt[]): { center: Pt; radius: number; }
```

**See Also:** [`arcLength`](arcLength.md) · [`catmullRom`](catmullRom.md) · [`closestPair`](closestPair.md) · [`curvature`](curvature.md) · [`douglasPeucker`](douglasPeucker.md) · [`frechetDistance`](frechetDistance.md) · [`hausdorffDistance`](hausdorffDistance.md)
<!-- END GENERATED -->

Smallest enclosing circle of a 2-D point set (Welzl's algorithm).

## Details

- `minimumEnclosingCircle(points)` returns `{ center, radius }` covering every input point; the circle is minimal.
- An empty point set throws `minimumEnclosingCircle: empty point set`.
- The supporting points (2 or 3) lie on the boundary; rounding can leave the extreme points inside by an ulp.

## Examples

### Basic Examples

```ts
minimumEnclosingCircle([
  [0, 0],
  [2, 0],
  [1, 2],
]); // => { center: [1, 0.75], radius: 1.25 }
```

## See Also

[`circumcircle`](circumcircle.md) is the 2-or-3-point special case; [`boundingBox`](../../hulls-tessellation/a-v/boundingBox.md) (hulls-tessellation) gives the axis-aligned counterpart.
