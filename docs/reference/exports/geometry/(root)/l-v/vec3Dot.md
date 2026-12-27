# vec3Dot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec3Dot(a: In, b: In, aOff?: number, bOff?: number): number
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Dot product of two 3-vectors.

## Details

- Returns `a0·b0 + a1·b1 + a2·b2`, read at `aOff` and `bOff` (both default `0`).
- The kernel takes no `out` array — the scalar result is the return value.
- Zero for perpendicular vectors; the sign classifies the angle between the vectors.

## Examples

### Basic Examples

```ts
vec3Dot([1, 2, 3], [4, 5, 6]); // => 32
```

### Scope

```ts
vec3Dot([1, 0, 0], [0, 1, 0]); // => 0
```

### Properties and Relations

```ts
const v = [2, 3, 6];
vec3Dot(v, v); // => 49
vec3Length(v) ** 2; // => 49
```

## See Also

[`vec2Dot`](vec2Dot.md) is the 2-D counterpart; [`vec3Length`](vec3Length.md) squares through the same sum; [`vec3Cross`](vec3Cross.md) produces a vector perpendicular to both inputs.
