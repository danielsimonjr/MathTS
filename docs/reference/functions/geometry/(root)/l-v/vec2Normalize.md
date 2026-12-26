# vec2Normalize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec2Normalize(out: Out, a: In, outOff?: number, aOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Normalizes a 2-vector to unit length, in place.

## Details

- Writes `a / vec2Length(a)` to `out` at `outOff`; `out` can be the same array as `a`.
- The kernel uses one square root and two divisions; off-range magnitudes fall back to `Math.hypot`.
- The zero vector has no direction: the kernel divides `0` by `0` and every component becomes NaN.

## Examples

### Basic Examples

```ts
vec2Normalize([0, 0], [3, 4]); // => [0.6, 0.8]
```

### Scope

```ts
const out = [0, 0, 0];
vec2Normalize(out, [2, 0], 1); // write at offset 1
out; // => [0, 1, 0]
```

### Possible Issues

- The zero vector yields NaN components, not an error:

```ts
Number.isNaN(vec2Normalize([0, 0], [0, 0])[0]); // => true
```

## See Also

[`vec2Length`](vec2Length.md) supplies the divisor; [`vec3Normalize`](vec3Normalize.md) and [`quatNormalize`](quatNormalize.md) follow the same pattern.
