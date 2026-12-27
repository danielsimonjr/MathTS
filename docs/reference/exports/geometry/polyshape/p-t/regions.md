# regions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
regions(ps: Polyshape): Polyshape[]
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Splits a polyshape into single-region polyshapes.

## Details

- `regions(ps)` returns one `Polyshape` per solid outer boundary, with its enclosing holes attached (each hole goes to the smallest-area outer ring that contains its first vertex).
- An empty polyshape gives an empty array; reassembling the regions by union recovers the original surface.

## Examples

### Basic Examples

```ts
const two = addboundary(
  polyshape([
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
  ]),
  [
    [10, 0],
    [12, 0],
    [12, 2],
    [10, 2],
  ]
);
regions(two).length; // => 2
```

## See Also

[`sortregions`](sortregions.md) orders them; [`numRegions`](../a-o/numRegions.md) says how many there are.
