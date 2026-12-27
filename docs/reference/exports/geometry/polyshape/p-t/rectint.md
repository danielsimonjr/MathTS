# rectint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
rectint(aInput: readonly number[] | readonly (readonly number[])[], bInput: readonly number[] | readonly (readonly number[])[]): number[][]
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Pairwise intersection area matrix of axis-aligned rectangles.

## Details

- `rectint(a, b)` takes each rectangle row as `[x, y, width, height]` with non-negative extents; a single rectangle gives one row.
- Returns the `m x n` matrix of intersection areas, row per `a`, column per `b`; disjoint pairs give `0`.

## Examples

### Basic Examples

```ts
rectint(
  [0, 0, 2, 2],
  [
    [1, 1, 3, 3],
    [5, 5, 1, 1],
  ]
); // => [[1, 0]]
```

The `2×2` square overlaps the first rectangle on a `1×1` patch, the second not at all.

### Scope

```ts
rectint(
  [
    [0, 0, 1, 1],
    [10, 10, 2, 2],
  ],
  [[0.5, 0.5, 2, 2]]
); // => [[0.25], [0]]
```

## See Also

[`overlaps`](../a-o/overlaps.md) answers the boolean question for polyshapes; [`polyIntersect`](polyIntersect.md) computes the polygon intersection itself.
