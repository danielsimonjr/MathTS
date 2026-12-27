# arcLength

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/curves.ts)

**Surfaces:** functions export

**Usage**

```ts
arcLength(curve: (t: number) => Pt, a: number, b: number): number
```

**See Also:** [`catmullRom`](catmullRom.md) · [`closestPair`](closestPair.md) · [`curvature`](curvature.md) · [`douglasPeucker`](douglasPeucker.md) · [`frechetDistance`](frechetDistance.md) · [`hausdorffDistance`](hausdorffDistance.md) · [`minimumEnclosingCircle`](minimumEnclosingCircle.md)
<!-- END GENERATED -->

Arc length of a parametric plane curve by numeric integration.

## Details

- `arcLength(curve, a, b)` sums a speed integral over the parameter window `[a, b]` (ordered internally, so swapped bounds give the same length); `curve` maps a parameter to an `[x, y]` point.
- The derivative is taken by a centered difference with `h = 1e-6`, so the result carries an absolute error of order `1e-9` even on the unit circle — quote the computed value, not the ideal.
- Integration runs over the normalized span, symmetric and smooth.

## Examples

### Basic Examples

```ts
const line = (t) => [t, 0];
arcLength(line, 0, 2); // => 1.9999999999256342
```

A straight segment's length comes back within `1e-10` of `2`.

### Scope

```ts
const circle = (t) => [Math.cos(t), Math.sin(t)];
arcLength(circle, 0, Math.PI); // => 3.141592653669237
```

The half-circle's length is `π` to the numeric method's accuracy.

## See Also

[`curvature`](curvature.md) measures the shape of the same curve; [`polygonPerimeter`](../../shapes/p-x/polygonPerimeter.md) (shapes) is the polyline path length.
