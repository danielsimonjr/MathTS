# quatConjugate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
quatConjugate(out: Out, q: In, outOff?: number, qOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md) · [`quatRotate`](quatRotate.md)
<!-- END GENERATED -->

Conjugates a quaternion: negates the vector part, keeps the scalar part.

## Details

- Quaternions are `[w, x, y, z]` in Hamilton order; writes `out[outOff..outOff+3]`.
- `out` can be the same array as `q`.
- For a unit quaternion the conjugate is the inverse rotation: `quatRotate(out, quatConjugate(g, q), quatRotate(g, q, v))` restores `v`.
- The conjugate changes no lengths: `quatNormalize` is unaffected by it.

## Examples

### Basic Examples

```ts
quatConjugate([0, 0, 0, 0], [0.5, 0.5, 0.5, 0.5]); // => [0.5, -0.5, -0.5, -0.5]
```

### Properties & Relations

```ts
const q = quatNormalize([0, 0, 0, 0], [1, 2, 3, 4]);
quatConjugate([0, 0, 0, 0], quatConjugate([0, 0, 0, 0], q)); // conjugation is an involution
// same as q
```

Conjugating twice returns the original quaternion.

## See Also

[`quatNormalize`](quatNormalize.md) re-normalizes; [`quatRotate`](quatRotate.md) applies the rotation; [`quaternionConjugate`](../../transforms/q-t/quaternionConjugate.md) in `transforms` is the plain-function counterpart.
