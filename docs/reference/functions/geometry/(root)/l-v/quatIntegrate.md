# quatIntegrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
quatIntegrate(out: Out, q: In, w: In, dt: number, outOff?: number, qOff?: number, wOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md) · [`quatRotate`](quatRotate.md)
<!-- END GENERATED -->

Steps a quaternion forward over a time step with a world-frame angular velocity, in place.

## Details

- Computes `q ← normalize(exp([0, w·dt/2]) ⊗ q)`. `q` is a Hamilton-order `[w, x, y, z]` quaternion and `w` is the angular-velocity 3-vector in world frame.
- The exponential-map step is exact for a constant angular velocity over the step — unlike linear interpolation, no accuracy is lost at large angles.
- A zero velocity leaves `q` normalized but unchanged.
- Writes at `outOff`; `out` can be the same array as `q`.

## Examples

### Basic Examples

```ts
const half = Math.PI / 2;
quatIntegrate([0, 0, 0, 0], [1, 0, 0, 0], [0, 0, half], 1); // ω = π/2 rad/s about z, 1 s
// => [0.7071067811865476, 0, 0, 0.7071067811865475]
```

A 90°/s angular velocity over one second is the 90° quaternion about `z`.

### Scope

```ts
quatIntegrate([0, 0, 0, 0], [1, 0, 0, 0], [0, 0, 0], 0.016); // no motion
// => [1, 0, 0, 0]
```

### Possible Issues

- `w` is a world-frame velocity: the axis is taken in the same frame the quaternion maps body vectors to. For a body-frame velocity conjugate first, or supply the axis in world frame.

## See Also

[`quatRotate`](quatRotate.md) applies one rotation; [`quatMultiply`](quatMultiply.md) composes two; [`slerp`](../../transforms/q-t/slerp.md) in `transforms` interpolates between two.
