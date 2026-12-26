# rotateVector3D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/transforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rotateVector3D(a: number[], b: number[], angle: number): number[]
rotateVector3D(a: VectorMatrix, b: number[] | VectorMatrix, angle: number): OutputMatrix
rotateVector3D(a: number[], b: VectorMatrix, angle: number): OutputMatrix
```

**See Also:** [`projectVector`](projectVector.md) · [`reflectVector`](reflectVector.md) · [`rotateVector2D`](rotateVector2D.md)
<!-- END GENERATED -->

Rotates a 3-D vector around an arbitrary axis by Rodrigues' rotation formula.

## Details

- `rotateVector3D(v, axis, angle)` rotates `v` around the axis through the origin; the axis is normalized internally, so its length does not matter.
- A zero axis has no direction: the vector is returned sliced but unchanged.
- The formula is `v·cos + (k × v)·sin + k(k·v)·(1 − cos)` with `k` the unit axis.

## Examples

### Basic Examples

```ts
rotateVector3D([1, 0, 0], [0, 0, 1], Math.PI / 2); // => [6.123233995736766e-17, 1, 0]
```

### Scope

```ts
rotateVector3D([1, 0, 0], [0, 1, 0], Math.PI); // => [-1, 0, -1.2246467991473532e-16]
```

A half turn about y maps `+x` to `−x`.

### Possible Issues

- A zero axis returns the vector unchanged rather than an error:

```ts
rotateVector3D([7, 8, 9], [0, 0, 0], 1); // => [7, 8, 9]
```

## See Also

[`rotateVector2D`](rotateVector2D.md) is the planar case; [`quaternionFromAxisAngle`](../../transforms/q-t/quaternionFromAxisAngle.md) plus [`quatRotate`](<../../(root)/l-v/quatRotate.md>) express the same rotation with quaternions.
