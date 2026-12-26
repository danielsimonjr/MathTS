# nsidedpoly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
nsidedpoly(n: number, options?: NsidedpolyOptions): Polyshape
```

**See Also:** [`addboundary`](addboundary.md) · [`boundary`](boundary.md) · [`boundaryshape`](boundaryshape.md) · [`holes`](holes.md) · [`inpolygon`](inpolygon.md) · [`isInterior`](isInterior.md) · [`ishole`](ishole.md) · [`isinterior`](isinterior-2.md)
<!-- END GENERATED -->

Regular `n`-sided polyshape (MATLAB `nsidedpoly` parity).

## Details

- `nsidedpoly(n, options?)` requires an integer `n >= 3`; other values throw.
- Size: `radius` (circumradius, default `1`) or `sideLength` — mutually exclusive, giving both throws.
- Position: `center` (default `[0, 0]`). Vertices sit symmetrically with a horizontal bottom edge.
- The result is a ready `Polyshape`, so every polyshape query applies.

## Examples

### Basic Examples

```ts
const hex = nsidedpoly(6);
hex.numsides(); // => 6
hex.area(); // => 2.5980762113533156
```

The unit-circumradius hexagon has area `(3√3)/2`.

### Scope

```ts
nsidedpoly(4).boundingbox(); // => { xlim: [-0.7071067811865475, 0.7071067811865476], ylim: [-0.7071067811865476, 0.7071067811865476] }
```

The unit square sits vertex-symmetric about the origin.

## See Also

[`polyshape`](../p-t/polyshape.md) is the general constructor; [`polybuffer`](../p-t/polybuffer.md) offsets a shape by distance instead of side count.
