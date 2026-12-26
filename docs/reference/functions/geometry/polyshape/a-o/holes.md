# holes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
holes(ps: Polyshape): Polyshape[]
```

**See Also:** [`addboundary`](addboundary.md) · [`boundary`](boundary.md) · [`boundaryshape`](boundaryshape.md) · [`inpolygon`](inpolygon.md) · [`isInterior`](isInterior.md) · [`ishole`](ishole.md) · [`isinterior`](isinterior-2.md) · [`issimplified`](issimplified.md)
<!-- END GENERATED -->

Extracts all holes of a polyshape as solid polyshapes.

## Details

- `holes(ps)` returns one new `Polyshape` per hole boundary, re-oriented CCW so each hole reads as a solid region.
- A polyshape without holes returns `[]`.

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
holes(withHole).map((h) => h.area()); // => [2]
```

The inner rectangle `[1, 1]–[3, 2]` surfaces as a solid shape of area 2.

## See Also

[`rmholes`](../p-t/rmholes.md) drops the holes instead; [`ishole`](ishole.md) classifies the boundaries.
