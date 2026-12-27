# rmholes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
rmholes(ps: Polyshape): Polyshape
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Removes every hole from a polyshape.

## Details

- `rmholes(ps)` copies the outer boundaries into a new `Polyshape` and simplifies them. The original shape retains its holes.
- Filling a hole adds its enclosed area to the solid region. A shape with no holes keeps its area.

## Examples

### Basic Examples

```ts
const withHole = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
  [NaN, NaN],
  [1, 1],
  [3, 1],
  [3, 2],
  [1, 2],
]);
const filled = rmholes(withHole);
filled.area(); // => 12
withHole.area(); // => 10
filled.area() - withHole.area(); // => 2
```

## See Also

[`holes`](../a-o/holes.md) extracts the holes as solids first; [`rmboundary`](rmboundary.md) removes one ring at a time.
