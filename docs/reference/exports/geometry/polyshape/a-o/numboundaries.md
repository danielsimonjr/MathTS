# numboundaries

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
numboundaries(ps: Polyshape): number
```

**See Also:** [`addboundary`](addboundary.md) · [`boundary`](boundary.md) · [`boundaryshape`](boundaryshape.md) · [`holes`](holes.md) · [`inpolygon`](inpolygon.md) · [`isInterior`](isInterior.md) · [`ishole`](ishole.md) · [`isinterior`](isinterior-2.md)
<!-- END GENERATED -->

Total number of boundaries (outer rings plus holes).

## Details

- `numboundaries(ps)` counts every boundary ring, outer and hole alike; an empty polyshape counts `0`.
- The instance method `ps.numboundaries()` is the same call.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
numboundaries(sq); // => 1
```

### Scope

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
numboundaries(withHole); // => 2
```

## See Also

[`numRegions`](numRegions.md) counts only the solid outer rings; [`ishole`](ishole.md) separates the two kinds.
