# vec3Cross

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec3Cross(out: Out, a: In, b: In, outOff?: number, aOff?: number, bOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Right-hand cross product `a × b` of two 3-vectors, in place.

## Details

- Writes `a × b` to `out` at `outOff` (default `0`); `out` can be the same array as `a` or `b`.
- The result is perpendicular to both inputs: `vec3Dot(cross, a)` and `vec3Dot(cross, b)` both return `0`.
- The length of the cross product is the area of the parallelogram the two vectors span; it vanishes exactly when the inputs are parallel.
- Right-handed coordinate system: `x × y = z`.

## Examples

### Basic Examples

```ts
vec3Cross([0, 0, 0], [1, 0, 0], [0, 1, 0]); // => [0, 0, 1]
```

### Scope

```ts
vec3Cross([0, 0, 0], [1, 2, 3], [4, 5, 6]); // => [-3, 6, -3]
```

### Properties and Relations

```ts
const cross = vec3Cross([0, 0, 0], [1, 0, 0], [0, 1, 0]);
vec3Dot(cross, [1, 0, 0]); // => 0
vec3Dot(cross, [0, 1, 0]); // => 0
```

### Possible Issues

- Parallel inputs yield the zero vector, not an error — test the length before dividing:

```ts
vec3Length(vec3Cross([0, 0, 0], [1, 0, 0], [2, 0, 0])); // => 0
```

## See Also

[`vec3Dot`](vec3Dot.md) measures the angle between vectors; [`quatRotate`](quatRotate.md) rotates a vector by a quaternion.
