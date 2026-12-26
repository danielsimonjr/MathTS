# quatMultiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
quatMultiply(out: Out, a: In, b: In, outOff?: number, aOff?: number, bOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatNormalize`](quatNormalize.md) · [`quatRotate`](quatRotate.md)
<!-- END GENERATED -->

Multiplies two quaternions in Hamilton order, in place.

## Details

- Quaternions are `[w, x, y, z]` in Hamilton order; `out` can be an input array.
- The Hamilton product is non-commutative: `a ⊗ b` and `b ⊗ a` encode different rotations for non-unit inputs.
- For unit quaternions the product composes the two rotations: `quatRotate(out, quatMultiply(g, a, b), v)` applies `a`'s rotation then `b`'s.
- Reads and writes go through `outOff`, `aOff`, `bOff`; allocation-free.

## Examples

### Basic Examples

```ts
quatMultiply([0, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]); // => [0, 0, 0, 1]
```

The unit basis quaternions multiply like the complex units: `i·j = k`.

### Scope

```ts
const qz = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
const zz = quatMultiply([0, 0, 0, 0], qz, qz);
zz; // => [0, 0, 0, 1.0000000000000002]
```

Two 90° rotations about `z` compose to 180°: the product is the pure `k` quaternion.

### Possible Issues

- Non-unit quaternions scale the result length: the kernel does not normalize; compose and then `quatNormalize`.

## See Also

[`quatNormalize`](quatNormalize.md) re-normalizes composed rotations; [`quatRotate`](quatRotate.md) applies one; [`quaternionMultiply`](../../transforms/q-t/quaternionMultiply.md) in `transforms` exposes the same arithmetic as a plain function.
