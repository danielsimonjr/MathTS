# vec2Length

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec2Length(a: In, aOff?: number): number
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Euclidean length of a 2-vector.

## Details

- Returns `sqrt(a0² + a1²)`, read at `aOff` (default `0`).
- For a plain sum of squares in `> SQUARES_SAFE_MIN` and `< SUM_SQ_MAX` the kernel uses one `Math.sqrt`; otherwise (extreme magnitudes) it falls back to `Math.hypot`, which never overflows or underflows.
- A vector with components around `1e-200` still returns the exact length because of that fallback — a plain `sqrt(x²)` implementation would lose it.

## Examples

### Basic Examples

```ts
vec2Length([3, 4]); // => 5
```

### Scope

```ts
vec2Length([1e-200, 0]); // => 1e-200
```

### Properties & Relations

```ts
const v = [3, 4];
vec2Dot(v, v); // equals vec2Length(v) squared: 25
```

## See Also

[`vec2Normalize`](vec2Normalize.md) divides by this value; [`vec3Length`](vec3Length.md) is the 3-D counterpart.
