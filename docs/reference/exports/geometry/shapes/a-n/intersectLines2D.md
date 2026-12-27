# intersectLines2D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/intersections.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/intersections.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
intersectLines2D(inputs_0: number[], inputs_1: number[], inputs_2: number[], inputs_3: number[]): number[] | null
intersectLines2D(inputs_0: ScientificVector, inputs_1: ScientificVector, inputs_2: ScientificVector, inputs_3: ScientificVector): number[] | OutputMatrix | null
```

**See Also:** [`intersectSegments2D`](intersectSegments2D.md)
<!-- END GENERATED -->

Intersection point of two infinite 2-D lines, each given by point and direction.

## Details

- `intersectLines2D(p1, d1, p2, d2)` solves for the intersection of line `p1 + t·d1` and line `p2 + s·d2`; the crossing point is placed on the first line's parameterization (`t`).
- Near-parallel lines (`|denom| < 1e-12`) return `null` — coincident lines also report `null` rather than a segment of solutions.
- The point is not clipped to the directions: any `t` is accepted, so this is the line-line intersection, not a segment one.
- Through the typed dispatch, a matrix reference input gets a matrix-shaped result back.

## Examples

### Basic Examples

```ts
intersectLines2D([0, 0], [1, 0], [0, 1], [0, -1]); // => [0, 0]
```

The `x`-axis and the vertical line through `[0, 1]` meet at the origin.

### Scope

```ts
intersectLines2D([0, 0], [1, 1], [0, 1], [1, -1]); // => [0.5, 0.5]
```

### Possible Issues

- Parallel (or identical) lines return `null`:

```ts
intersectLines2D([0, 0], [1, 0], [0, 1], [2, 0]); // => null
```

## See Also

[`intersectSegments2D`](intersectSegments2D.md) clips to both segments; [`segmentSegmentClosest`](../../intersections/f-s/segmentSegmentClosest.md) (intersections) handles the 3-D case.
