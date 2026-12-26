# vec2Scale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec2Scale(out: Out, a: In, s: number, outOff?: number, aOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Scales a 2-vector component-wise by a scalar, with an out-first kernel signature.

## Details

- Computes `(s·a0, s·a1)`; `out` can be the same array as `a`.
- The write lands at `outOff`, the read starts at `aOff`; both default to `0`.
- Allocation-free: nothing outside the two target components is touched.

## Examples

### Basic Examples

```ts
vec2Scale([0, 0], [3, -2], 2); // => [6, -4]
```

### Properties and Relations

```ts
const scaled = vec2Scale([0, 0], [3, 4], 2);
scaled; // => [6, 8]
vec2Length(scaled); // => 10
vec2Dot([...scaled], [3, 4]); // same direction: dot product stays positive
```

`vec2Dot(scaled, [3, 4])` returns `6·3 + 8·4 = 50 > 0`, so scaling never reverses direction.

## See Also

[`vec2Normalize`](vec2Normalize.md) divides by the length instead of multiplying; [`vec2ScaleAndAdd`](vec2ScaleAndAdd.md) accumulates.
