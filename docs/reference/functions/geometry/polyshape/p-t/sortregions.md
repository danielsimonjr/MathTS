# sortregions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
sortregions(ps: Polyshape, criterion?: PolyshapeSortCriterion, direction?: PolyshapeSortDirection): Polyshape
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Sorts the regions of a polyshape by a criterion.

## Details

- `sortregions(ps, criterion?, direction?)` splits via `regions`, orders the single-region polyshapes by `'area'` (default), `'centroid'` (distance from the origin) or `'perimeter'`, ascending (default) or `'descend'`, and recombines them into one polyshape.
- Region order determines the boundary order of the recombined result.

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
sortregions(two).numRegions; // => 2
```

Ascending area puts the `4`-area region before the `12`-area one.

## See Also

[`sortboundaries`](sortboundaries.md) orders raw rings; [`regions`](regions.md) returns the unsorted split.
