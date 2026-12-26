# quaternionConjugate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/quaternion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/quaternion.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quaternionConjugate(q: Quat): number[]
quaternionConjugate(a: VectorMatrix): OutputMatrix
```

**See Also:** [`quaternionExp`](quaternionExp.md) · [`quaternionFromAxisAngle`](quaternionFromAxisAngle.md) · [`quaternionFromEuler`](quaternionFromEuler.md) · [`quaternionFromRotationMatrix`](quaternionFromRotationMatrix.md) · [`quaternionInverse`](quaternionInverse.md) · [`quaternionLog`](quaternionLog.md) · [`quaternionMultiply`](quaternionMultiply.md) · [`quaternionNormalize`](quaternionNormalize.md)
<!-- END GENERATED -->

Conjugate of a quaternion `[w, x, y, z]`: negates the vector part.

## Details

- Returns `[w, −x, −y, −z]`; for unit quaternions the conjugate is the inverse rotation.
- Zero-magnitude inputs throw on the rotation-taking functions only — the conjugate itself never throws and never normalizes.

## Examples

### Basic Examples

```ts
quaternionConjugate([0.5, 0.5, 0.5, 0.5]); // => [0.5, -0.5, -0.5, -0.5]
```

### Properties and Relations

```ts
const q = quaternionNormalize([1, 2, 3, 4]);
quaternionConjugate(quaternionConjugate(q)); // => [0.18257418583505536, 0.3651483716701107, 0.5477225575051661, 0.7302967433402214]
```

Conjugating twice returns the original `q`.

## See Also

[`quaternionNormalize`](quaternionNormalize.md) unit-forms first; [`quatConjugate`](<../../(root)/l-v/quatConjugate.md>) (root category) is the out-first kernel form.
