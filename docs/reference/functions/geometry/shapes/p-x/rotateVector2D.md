# rotateVector2D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/transforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rotateVector2D(v: number[], angle: f64): number[]
rotateVector2D(a: VectorMatrix, angle: number): OutputMatrix
```

**See Also:** [`projectVector`](projectVector.md) · [`reflectVector`](reflectVector.md) · [`rotateVector3D`](rotateVector3D.md)
<!-- END GENERATED -->

Rotates a 2-D vector by an angle in radians (counter-clockwise).

## Details

- The rotation matrix `[cos, −sin; sin, cos]` is applied directly; the input length is preserved.
- The angle follows the standard math convention: positive angles rotate counter-clockwise.

## Examples

### Basic Examples

```ts
rotateVector2D([1, 0], Math.PI / 2); // => [6.123233995736766e-17, 1]
```

A quarter turn of the x-axis unit vector lands on the y-axis, up to floating-point error.

### Scope

```ts
rotateVector2D([1, 0], Math.PI / 4); // => [0.7071067811865476, 0.7071067811865475]
```

## See Also

[`rotateVector3D`](rotateVector3D.md) rotates about an axis; [`angle2D`](../a-n/angle2D.md) measures the angle between two vectors.
