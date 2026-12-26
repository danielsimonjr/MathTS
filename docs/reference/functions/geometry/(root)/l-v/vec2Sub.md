# vec2Sub

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec2Sub(out: Out, a: In, b: In, outOff?: number, aOff?: number, bOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Subtracts `b` from `a` component-wise, in 2-D, with an out-first kernel signature.

## Details

- Computes `(a0 − b0, a1 − b1)` at the given offsets; `out` can alias an input.
- The kernel is allocation-free; nothing outside `out[outOff..outOff+1]` is touched.
- Offsets default to `0` for `outOff`, `aOff` and `bOff`.

## Examples

### Basic Examples

```ts
vec2Sub([0, 0], [5, 7], [2, 3]); // => [3, 4]
```

### Properties and Relations

```ts
const restored = vec2Sub([0, 0], vec2Add([0, 0], [5, 7], [2, 3]), [2, 3]);
restored; // => [5, 7]
```

## See Also

[`vec2Add`](vec2Add.md) is the inverse operation; [`vec3Sub`](vec3Sub.md) is the 3-D counterpart.
