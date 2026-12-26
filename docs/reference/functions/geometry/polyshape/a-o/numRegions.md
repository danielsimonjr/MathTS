# numRegions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
numRegions(shape: Polyshape | AlphaShape | AlphaShapeLike): number
```

**See Also:** [`addboundary`](addboundary.md) · [`boundary`](boundary.md) · [`boundaryshape`](boundaryshape.md) · [`holes`](holes.md) · [`inpolygon`](inpolygon.md) · [`isInterior`](isInterior.md) · [`ishole`](ishole.md) · [`isinterior`](isinterior-2.md)
<!-- END GENERATED -->

Number of disconnected solid regions.

## Details

- `numRegions(ps)` counts the solid outer boundaries of a `Polyshape`; the same function also accepts an `AlphaShape` (or `alphaShape()` result), where it counts connected simplex components instead.
- The casing matters: this is the MATLAB `NumRegions`-style getter surface; `numboundaries` counts holes too.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
numRegions(sq); // => 1
```

### Scope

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
numRegions(two); // => 2
```

## See Also

[`numboundaries`](numboundaries.md) adds the hole count; [`sortregions`](../p-t/sortregions.md) orders the regions this counts.
