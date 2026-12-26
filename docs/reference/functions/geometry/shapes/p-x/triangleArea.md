# triangleArea

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/areas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/areas.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
triangleArea(aInput: ScientificVector, bInput: ScientificVector, cInput: ScientificVector): f64
```

**See Also:** [`polygonArea`](polygonArea.md)
<!-- END GENERATED -->

Unsigned shoelace area of a triangle from its three 2-D vertices.

## Details

- Vertex order does not matter: the formula takes the absolute value.
- The typed dispatch accepts coordinate-shaped inputs; the scalar result is `|x_c(y_a − y_b) + ...| / 2`.
- For integer coordinates the result is exact (a half-integer at worst).

## Examples

### Basic Examples

```ts
triangleArea([0, 0], [4, 0], [0, 3]); // => 6
```

### Properties and Relations

`polygonArea` with three vertices gives the same value:

```ts
polygonArea([
  [0, 0],
  [4, 0],
  [0, 3],
]); // => 6
```

## See Also

[`polygonArea`](polygonArea.md) generalizes to any ordered outline; [`area`](../a-n/area.md) dispatches a shape descriptor here.
