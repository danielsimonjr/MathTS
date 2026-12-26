# vec3Length

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec3Length(a: In, aOff?: number): number
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Euclidean length of a 3-vector.

## Details

- Returns `sqrt(a0² + a1² + a2²)`, read at `aOff` (default `0`).
- A plain `Math.sqrt` of the sum of squares serves the normal range; extreme magnitudes fall back to `Math.hypot`, which never overflows or underflows.
- The kernel takes no `out` array — the scalar result is the return value.

## Examples

### Basic Examples

```ts
vec3Length([2, 3, 6]); // => 7
```

### Properties & Relations

```ts
const v = [2, 3, 6];
vec3Dot(v, v); // equals vec3Length(v) squared: 49
```

## See Also

[`vec3Normalize`](vec3Normalize.md) divides by this value; [`vec2Length`](vec2Length.md) is the 2-D counterpart.
