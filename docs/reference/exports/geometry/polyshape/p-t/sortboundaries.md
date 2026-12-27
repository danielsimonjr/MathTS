# sortboundaries

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
sortboundaries(ps: Polyshape, criterion?: PolyshapeSortCriterion, direction?: PolyshapeSortDirection): Polyshape
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Sorts the boundaries of a polyshape by a criterion.

## Details

- `sortboundaries(ps, criterion?, direction?)` orders the stored boundary rings by `'area'` (default), `'centroid'` (distance from the origin) or `'perimeter'`, ascending (default) or `'descend'`.
- The result polyshape keeps the same simplified flag; the boundary indices used elsewhere re-number to the new order.
- Unknown criteria or directions throw.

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
sortboundaries(withHole).numboundaries(); // => 2
```

Sorting re-orders the rings (hole last, being the smaller area) without changing the surface.

## See Also

[`sortregions`](sortregions.md) orders the split regions instead; [`boundary`](../a-o/boundary.md) reads the rings in the stored order.

## Possible Issues

- Re-ordering a polyshape invalidates the boundary indices any earlier `boundary(ps, id)` call relied on.
