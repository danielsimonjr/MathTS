# turningdist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polyshape/polyshape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polyshape/polyshape.ts)

**Surfaces:** functions export

**Usage**

```ts
turningdist(aInput: Polyshape | readonly (readonly number[])[], bInput: Polyshape | readonly (readonly number[])[]): number
```

**See Also:** [`addboundary`](../a-o/addboundary.md) · [`boundary`](../a-o/boundary.md) · [`boundaryshape`](../a-o/boundaryshape.md) · [`holes`](../a-o/holes.md) · [`inpolygon`](../a-o/inpolygon.md) · [`isInterior`](../a-o/isInterior.md) · [`ishole`](../a-o/ishole.md) · [`isinterior`](../a-o/isinterior-2.md)
<!-- END GENERATED -->

L2 turning-function distance between two simple polygons.

## Details

- `turningdist(a, b)` accepts `Polyshape` instances or raw 2-D vertex lists and computes the exact Arkin et al. (1991) distance: invariant under translation, rotation, uniform scaling and cyclic vertex re-indexing.
- The result is `0` exactly when the two polygons are similar (in exact arithmetic; floating-point inputs leave rounding at the level of `1e-16` here).
- The distance is non-negative; it does not require the polygons to share vertex counts.

## Examples

### Basic Examples

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
turningdist(translate(sq, 1, 1), sq); // => 0
```

Translation, rotation and scaling do not move the measure — only shape change does.

### Scope

```ts
const sq = polyshape([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]);
turningdist(polyRotate(sq, 0.3), sq); // => 5.93439168722175e-17
```

A rotated copy matches to floating-point error.

## See Also

[`ReflectionTransform`](../../transforms/q-t/ReflectionTransform.md) (transforms) applies a known mirror instead of measuring shape distance; [`procrustes`](../../hulls-tessellation/a-v/procrustes.md) (hulls-tessellation) fits the rigid best-fit.
