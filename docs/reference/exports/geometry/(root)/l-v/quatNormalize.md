# quatNormalize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
quatNormalize(out: Out, q: In, outOff?: number, qOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatRotate`](quatRotate.md)
<!-- END GENERATED -->

Normalizes a quaternion to unit length, in place.

## Details

- Quaternions are `[w, x, y, z]` in Hamilton order; write lands at `outOff` (default `0`); `out` can be the same array as `q`.
- One square root and four divisions per call; off-range magnitudes fall back to `Math.hypot`.
- Only a unit quaternion represents a pure rotation; scale factors in the input are stripped by normalization.

## Examples

### Basic Examples

```ts
quatNormalize([0, 0, 0, 0], [1, 1, 1, 1]); // => [0.5, 0.5, 0.5, 0.5]
```

### Properties and Relations

```ts
const unit = quatNormalize([0, 0, 0, 0], [1, 2, 3, 4]);
Math.hypot(...unit); // => 1
```

The four components of a unit quaternion satisfy `w² + x² + y² + z² = 1`.

### Possible Issues

The zero quaternion has no direction. Dividing its components by zero gives `NaN` in all four slots.

```ts
const q = [0, 0, 0, 0];
quatNormalize(q, q).every(Number.isNaN); // => true
```

## See Also

[`quatMultiply`](quatMultiply.md) composes rotations; [`quatRotate`](quatRotate.md) applies them; [`quaternionNormalize`](../../transforms/q-t/quaternionNormalize.md) in `transforms` is the plain-function counterpart.
