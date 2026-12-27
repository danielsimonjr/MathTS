# vec3Normalize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec3Normalize(out: Out, a: In, outOff?: number, aOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Normalizes a 3-vector to unit length, in place.

## Details

- Writes `a / vec3Length(a)` to `out` at `outOff`; `out` can be the same array as `a`.
- One square root and three divisions; off-range magnitudes fall back to `Math.hypot`.
- The zero vector divides `0` by `0`: every component becomes NaN.

## Examples

### Basic Examples

```ts
vec3Normalize([0, 0, 0], [2, 3, 6]); // => [0.2857142857142857, 0.42857142857142855, 0.8571428571428571]
```

### Possible Issues

- The zero vector yields NaN components, not an error:

```ts
Number.isNaN(vec3Normalize([0, 0, 0], [0, 0, 0])[0]); // => true
```

## See Also

[`vec3Length`](vec3Length.md) supplies the divisor; [`vec2Normalize`](vec2Normalize.md) and [`quatNormalize`](quatNormalize.md) follow the same pattern.
