# polygonArea

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/areas.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/areas.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
polygonArea(verticesInput: NativeMatrixInput<number[][]>): f64
```

**See Also:** [`triangleArea`](triangleArea.md)
<!-- END GENERATED -->

Shoelace area of an ordered 2-D polygon.

## Details

- Unsigned area: traversal direction (clockwise or counter-clockwise) does not change the result.
- Fewer than 3 vertices return `0`.
- The polygon must not self-intersect for the answer to be the geometric area; a self-crossing outline cancels regions instead.
- Accepts matrix inputs through `NativeMatrixInput` conversion.

## Examples

### Basic Examples

```ts
polygonArea([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]); // => 12
```

### Scope

```ts
polygonArea([
  [0, 0],
  [0, 3],
  [4, 3],
  [4, 0],
]); // => 12
```

The clockwise ordering gives the same unsigned value.

### Possible Issues

- Degenerate input returns `0` instead of an error:

```ts
polygonArea([
  [0, 0],
  [1, 1],
]); // => 0
```

## See Also

[`polygonPerimeter`](polygonPerimeter.md) is the boundary length; [`centroid`](../a-n/centroid.md) and [`area`](../a-n/area.md) build on the same shoelace decomposition.
