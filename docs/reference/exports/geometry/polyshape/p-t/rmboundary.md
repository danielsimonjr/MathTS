# rmboundary

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
rmboundary(ps: Polyshape, ids: number | readonly number[]): Polyshape
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Removes one or more boundary rings from a polyshape.

## Details

- `rmboundary(ps, ids)` takes one index or an index array and rebuilds the polyshape without those boundaries; out-of-range or non-integer ids throw.
- Removing a ring can merge or disconnect the surface: the result re-simplifies, so a shared hole's parent can disappear.
- The surviving boundaries keep their relative order.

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
rmboundary(withHole, 1).area(); // => 12
```

Dropping the hole boundary restores the full rectangle area.

## See Also

[`rmholes`](rmholes.md) removes every hole at once; [`addboundary`](../a-o/addboundary.md) is the add direction.
