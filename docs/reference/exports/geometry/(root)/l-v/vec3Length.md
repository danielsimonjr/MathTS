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

- Read 3 components starting at `aOff` (default `0`) and return the square root of their sum of squares.
- For very small or large components the kernel uses `Math.hypot` to avoid losing the result when intermediate squares underflow or overflow. A length beyond the finite range still gives `Infinity`.

## Examples

### Basic Examples

```ts
vec3Length([2, 3, 6]); // => 7
```

### Properties and Relations

```ts
const v = [2, 3, 6];
vec3Dot(v, v); // => 49
vec3Length(v) ** 2; // => 49
```

### Scope

Scaling the answer back makes it easy to check a length whose intermediate squares exceed the floating-point range.

```ts
vec3Length([2e200, 3e200, 6e200]) / 1e200; // => 7
```

## See Also

[`vec3Normalize`](vec3Normalize.md) divides by this value; [`vec2Length`](vec2Length.md) is the 2-D counterpart.
