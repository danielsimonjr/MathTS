# mat3Inverse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
mat3Inverse(out: Out, m: In, outOff?: number, mOff?: number): Out
```

**See Also:** [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md) · [`quatRotate`](quatRotate.md)
<!-- END GENERATED -->

Inverts a 3x3 column-major matrix in place, with the adjugate over the determinant.

## Details

- Inputs and output are nine-number flat arrays in **column-major** order: elements `0–2` are the first column.
- Elements of `out` are written at `outOff`; `out` can be the same array as the input `m`.
- The implementation computes nine cofactors plus one determinant and then divides — allocation-free and branch-free.
- An exactly singular matrix yields infinite or NaN elements and a nearly singular matrix yields large finite elements; no exception is thrown and no singularity flag exists.

## Examples

### Basic Examples

```ts
const inv = mat3Inverse([0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 2, 3, 4, 5, 6, 7, 8, 10]);
inv; // => [-0.6666666666666666, -1.3333333333333333, 1, -0.6666666666666666, 3.6666666666666665, -2, 1, -2, 1]
```

### Scope

```ts
const m = [1, 2, 3, 4, 5, 6, 7, 8, 10];
mat3Inverse(m, m); // in place: out is the input array
m; // => [-0.6666666666666666, -1.3333333333333333, 1, -0.6666666666666666, 3.6666666666666665, -2, 1, -2, 1]
```

### Properties and Relations

```ts
const a = [1, 2, 3, 4, 5, 6, 7, 8, 10];
const prod = mat3Multiply(
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  a,
  mat3Inverse([0, 0, 0, 0, 0, 0, 0, 0, 0], a)
);
prod.map(Math.round); // => [1, 0, 0, 0, 1, 0, 0, 0, 1]
```

### Possible Issues

- A singular input returns NaN elements instead of an error:

```ts
mat3Inverse([0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 2, 3, 2, 4, 6, 7, 8, 10])[0]; // => -Infinity
```

## See Also

[`mat3Multiply`](mat3Multiply.md) and [`mat3Transpose`](mat3Transpose.md) use the same flat column-major layout; [`mat4Invert`](../../transforms/a-p/mat4Invert.md) inverts 4x4 matrices.
