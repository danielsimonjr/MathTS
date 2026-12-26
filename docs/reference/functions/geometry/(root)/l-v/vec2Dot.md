# vec2Dot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec2Dot(a: In, b: In, aOff?: number, bOff?: number): number
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Dot product of two 2-vectors.

## Details

- Returns `a0·b0 + a1·b1`, read at `aOff` and `bOff` (both default `0`).
- The kernel is allocation-free and takes no `out` array — the scalar result is the return value.
- With one vector normalized, the dot product equals the signed length of the projection of the other vector onto it.

## Examples

### Basic Examples

```ts
vec2Dot([1, 2], [3, 4]); // => 11
```

### Scope

```ts
vec2Dot([1, 0], [0, 1]); // => 0
```

### Properties and Relations

```ts
const v = [3, 4];
vec2Dot(v, v); // => 25
vec2Length(v) ** 2; // => 25
```

`vec2Dot(v, v)` returns `25`, and `vec2Length(v)` returns `5`.

## See Also

[`vec3Dot`](vec3Dot.md) is the 3-D counterpart; [`vec2Length`](vec2Length.md) squares through the same sum.
