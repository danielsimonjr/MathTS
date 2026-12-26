# quaternionMultiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionMultiply(a: number[], b: number[]): number[]
quaternionMultiply(a: VectorMatrix, b: Quat | VectorMatrix): OutputMatrix
quaternionMultiply(a: Quat, b: VectorMatrix): OutputMatrix
```

**See Also:** [`quaternionConjugate`](quaternionConjugate.md) · [`quaternionExp`](quaternionExp.md) · [`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) · [`quaternionFromEuler`](quaternionFromEuler.md) · [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) · [`quaternionInverse`](quaternionInverse.md) · [`quaternionLog`](quaternionLog.md) · [`quaternionNormalize`](quaternionNormalize.md)
<!-- END GENERATED -->

Hamilton product of two quaternions `[w, x, y, z]`.

## Details

- `quaternionMultiply(q1, q2)` applies `q2` first, then `q1`; the product is non-commutative, so the order matters.
- The basis units multiply like the complex units: `i·j = k`, `j·k = i`, `k·i = j`.
- Zero-magnitude inputs throw; the kernel returns a fresh 4-element array.

## Examples

### Basic Examples

```ts
quaternionMultiply([0, 1, 0, 0], [0, 0, 1, 0]); // => [0, 0, 0, 1]
```

`i·j = k` in Hamilton order.

### Properties and Relations

For unit quaternions the product composes rotations (`q2` first, then `q1`):

```ts
const qz = quaternionFromAxisAngle([0, 0, 1], Math.PI / 2);
quaternionRotate(quaternionMultiply(qz, qz), [1, 0, 0]); // => [-1, 4.440892098500626e-16, 0]
```

Two quarter turns about `z` send `+x` to `−x`.

## See Also

[`quatMultiply`](<../../(root)/l-v/quatMultiply.md>) (root category) is the out-first kernel form; [`quaternionRotate`](quaternionRotate.md) applies a product to a vector.
