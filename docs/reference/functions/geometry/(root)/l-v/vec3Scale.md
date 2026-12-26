# vec3Scale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec3Scale(out: Out, a: In, s: number, outOff?: number, aOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Scales a 3-vector component-wise by a scalar, with an out-first kernel signature.

## Details

- Computes `(s·a0, s·a1, s·a2)`; `out` can be the same array as `a`.
- Write lands at `outOff`, read starts at `aOff`; both default to `0`.
- Allocation-free; only the three target components are written.

## Examples

### Basic Examples

```ts
vec3Scale([0, 0, 0], [1, -2, 4], 0.5); // => [0.5, -1, 2]
```

### Properties and Relations

```ts
const scaled = vec3Scale([0, 0, 0], [2, 3, 6], 2);
scaled; // => [4, 6, 12]
vec3Length(scaled); // => 14
```

Scaling by `s` multiplies the length by `|s|` (here `2 · 7 = 14`).

## See Also

[`vec3Normalize`](vec3Normalize.md) divides by the length; [`vec3ScaleAndAdd`](vec3ScaleAndAdd.md) accumulates; [`vec2Scale`](vec2Scale.md) is the 2-D counterpart.
