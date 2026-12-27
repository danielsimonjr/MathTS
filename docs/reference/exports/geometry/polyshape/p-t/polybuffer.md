# polybuffer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
polybuffer(input: Polyshape | readonly number[] | readonly (readonly number[])[], distance: number, options?: PolybufferOptions): Polyshape
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

Offsets a polyshape, polygon or point by a distance (MATLAB `polybuffer` parity).

## Details

- `polybuffer(input, distance, options?)` accepts a `Polyshape`, a 2-D polygon vertex array, or a single `[x, y]` point; positive distance expands, negative erodes, `0` preserves.
- `options.jointType` is `'round'` (default), `'miter'`, or `'square'`; `miterLimit` (default `2`) caps the miter spike and `arcResolution` sets segments per corner for round joins.
- A single point buffers into a disk (square with `'square'` joints) of the given radius.
- The result is a new simplified polyshape; eroding can dissolve small regions away.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
polybuffer(sq, 0.5).area(); // => 19.776457135307556
```

The round joints add the arc segments that grow the area past the plain `4 · 0.5` offset box.

### Scope

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
polybuffer(sq, 0.5, { jointType: 'miter' }).area(); // => 20
```

Mitered corners reach the sharp offset corners: exactly the `5 × 4` box.

## See Also

[`minkowskiSum`](../../polygons-predicates/a-p/minkowskiSum.md) (polygons-predicates) dilates by a convex polygon instead of a distance; [`polyScale`](polyScale.md) scales about a point without offsetting.
