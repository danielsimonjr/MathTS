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

- Read 2 components starting at `aOff` (default `0`) and return the square root of their sum of squares.
- For very small or large components the kernel uses `Math.hypot` to avoid losing the result when intermediate squares underflow or overflow. A length beyond the finite range still gives `Infinity`.

## Examples

### Basic Examples

```ts
vec2Length([3, 4]); // => 5
```

### Scope

```ts
vec2Length([1e-200, 0]) / 1e-200; // => 1
```

### Properties and Relations

```ts
const v = [3, 4];
vec2Dot(v, v); // => 25
vec2Length(v) ** 2; // => 25
```

## See Also

[`vec2Normalize`](vec2Normalize.md) divides by this value; [`vec3Length`](vec3Length.md) is the 3-D counterpart.
