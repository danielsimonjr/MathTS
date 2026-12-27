# rmslivers

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
rmslivers(ps: Polyshape, tol: number): Polyshape
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Removes thin slivers whose effective thickness falls below a tolerance.

## Details

- `rmslivers(ps, tol)` drops boundaries whose effective thickness `2·|area| / perimeter` (or absolute area) falls below `tol`; the joint condition is `thickness >= tol` **and** `|area| >= tol²/4`.
- `tol` must be a finite non-negative number; `0` keeps everything.
- The result re-simplifies from the kept rings.

## Examples

### Basic Examples

```ts
const sliver = polyUnion(
  polyshape([
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
  ]),
  polyshape([
    [0, 100],
    [0, 100.001],
    [3, 100.001],
    [3, 100],
  ])
);
rmslivers(sliver, 0.01).numRegions; // => 1
```

The `3 x 0.001` hairline region (thickness `0.001`) drops; the square stays.

## See Also

[`rmboundary`](rmboundary.md) removes by index instead of measure; [`polybuffer`](polybuffer.md) with a negative distance shrinks a shape but keeps it.
