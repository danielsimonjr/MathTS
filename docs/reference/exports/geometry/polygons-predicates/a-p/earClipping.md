# earClipping

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/polygon-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/polygon-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
earClipping(poly: readonly Pt[]): Array<[number, number, number]>
```

**See Also:** [`minkowskiSum`](minkowskiSum.md) · [`polygonClip`](polygonClip.md)
<!-- END GENERATED -->

Triangulates a simple polygon by ear clipping.

## Details

- `earClipping(poly)` returns triangles as index triples into the input vertices, oriented like the input polygon (the winding is normalized internally).
- The algorithm clips one convex "ear" at a time; a reflex vertex inside a candidate ear blocks it (a closed-triangle test over the remaining indices).
- Non-simple or degenerate polygons that admit no ear throw `earClipping: no ear found; polygon may not be simple`.
- A triangle input returns that one triangle; collinear-only results are dropped rather than emitted.

## Examples

### Basic Examples

```ts
earClipping([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]); // => [[3, 0, 1], [1, 2, 3]]
```

The rectangle triangulates into two triangles, indices into the input.

### Possible Issues

- A non-simple polygon can exhaust all ears and throw rather than returning a wrong triangulation.

## See Also

[`delaunayTriangulation`](../../shapes/a-n/delaunayTriangulation.md) (shapes) triangulates a point set instead; [`triangulation`](../../triangulation/a-v/triangulation.md) (triangulation) consumes the connectivity.
