# quaternionNormalize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionNormalize(q: Quat): number[]
quaternionNormalize(a: VectorMatrix): OutputMatrix
```

**See Also:** [`quaternionConjugate`](quaternionConjugate.md) · [`quaternionExp`](quaternionExp.md) · [`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) · [`quaternionFromEuler`](quaternionFromEuler.md) · [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) · [`quaternionInverse`](quaternionInverse.md) · [`quaternionLog`](quaternionLog.md) · [`quaternionMultiply`](quaternionMultiply.md)
<!-- END GENERATED -->

Unit-normalizes a quaternion `[w, x, y, z]`.

## Details

- Divides each component by the quaternion magnitude; the result represents the same rotation when the input was a positive scale of a rotation quaternion.
- The magnitude must be finite and non-zero: the zero quaternion or a non-finite component throws.

## Examples

### Basic Examples

```ts
quaternionNormalize([1, 1, 1, 1]); // => [0.5, 0.5, 0.5, 0.5]
```

### Scope

```ts
quaternionNormalize([1, 2, 3, 4]); // => [0.18257418583505536, 0.3651483716701107, 0.5477225575051661, 0.7302967433402214]
```

### Possible Issues

The zero quaternion has no unit direction. Check for a zero magnitude before normalizing a measured orientation.

```ts
let rejected = false;
try {
  quaternionNormalize([0, 0, 0, 0]);
} catch (error) {
  rejected = error instanceof Error;
}
rejected; // => true
```

## See Also

[`quatNormalize`](<../../(root)/l-v/quatNormalize.md>) (root category) is the out-first kernel form; [`quaternionInverse`](quaternionInverse.md) and [`quaternionSlerp`](quaternionSlerp.md) build on the unit form.
