# vec3Sub

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec3Sub(out: Out, a: In, b: In, outOff?: number, aOff?: number, bOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Subtracts `b` from `a` component-wise, in 3-D, with an out-first kernel signature.

## Details

- Computes `(a0 − b0, a1 − b1, a2 − b2)`; `out` can alias an input.
- Offsets default to `0`; allocation-free.
- The difference of two points is the vector that carries one to the other; the difference of two vectors is not a point.

## Examples

### Basic Examples

```ts
vec3Sub([0, 0, 0], [1, 2, 3], [1, 1, 1]); // => [0, 1, 2]
```

### Properties and Relations

```ts
const a = [1, 2, 3];
const restored = vec3Sub([0, 0, 0], vec3Add([0, 0, 0], a, [4, 5, 6]), [4, 5, 6]);
restored; // => [1, 2, 3]
```

## See Also

[`vec3Add`](vec3Add.md) inverts the operation; [`vec2Sub`](vec2Sub.md) is the 2-D counterpart.
