# intersectSegments2D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/intersections.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/intersections.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
intersectSegments2D(inputs_0: number[], inputs_1: number[], inputs_2: number[], inputs_3: number[]): number[] | null
intersectSegments2D(inputs_0: ScientificVector, inputs_1: ScientificVector, inputs_2: ScientificVector, inputs_3: ScientificVector): number[] | OutputMatrix | null
```

**See Also:** [`intersectLines2D`](intersectLines2D.md)
<!-- END GENERATED -->

Intersection point of two 2-D line segments, or `null` when they do not cross.

## Details

- The solver computes parameters `t` (segment A) and `u` (segment B) and reports a point only when both lie in `[0, 1]`.
- Near-parallel segments (`|denom| < 1e-12`) return `null` — collinear overlap is not detected as a crossing.
- Endpoint touching counts: `t` and `u` of exactly `0` or `1` are accepted.

## Examples

### Basic Examples

```ts
intersectSegments2D([0, 0], [2, 2], [0, 2], [2, 0]); // => [1, 1]
```

### Scope

```ts
intersectSegments2D([0, 0], [1, 1], [2, 2], [3, 3]); // => null
```

Collinear, non-overlapping segments cross nowhere.

### Possible Issues

- Overlapping collinear segments return `null` even though they share a continuum of points.

## See Also

[`intersectLines2D`](intersectLines2D.md) drops the segment clipping; [`polygonClip`](../../polygons-predicates/a-p/polygonClip.md) (polygons-predicates) clips polygons against half-planes.
