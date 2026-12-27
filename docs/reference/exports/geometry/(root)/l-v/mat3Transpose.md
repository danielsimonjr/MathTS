# mat3Transpose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
mat3Transpose(out: Out, m: In, outOff?: number, mOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md) · [`quatRotate`](quatRotate.md)
<!-- END GENERATED -->

Transposes a 3x3 column-major matrix in place.

## Details

- Input and output are nine-number flat arrays in **column-major** order.
- Elements are written at `outOff`; `out` can be the same array as `m`.
- Transposing swaps the roles of rows and columns in the flat layout without touching the diagonal elements `0`, `4` and `8`.
- For an orthogonal rotation matrix the transpose is the inverse, so `mat3Transpose` doubles as the cheap inverse of a pure rotation.

## Examples

### Basic Examples

```ts
mat3Transpose([0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 2, 3, 4, 5, 6, 7, 8, 10]); // => [1, 4, 7, 2, 5, 8, 3, 6, 10]
```

### Scope

```ts
const m = [1, 2, 3, 4, 5, 6, 7, 8, 10];
mat3Transpose(m, m); // in place
m; // => [1, 4, 7, 2, 5, 8, 3, 6, 10]
```

### Properties and Relations

```ts
const m = [1, 2, 3, 4, 5, 6, 7, 8, 10];
const back = mat3Transpose(
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  mat3Transpose([0, 0, 0, 0, 0, 0, 0, 0, 0], m)
);
back; // m unchanged: transpose is an involution
back; // => [1, 2, 3, 4, 5, 6, 7, 8, 10]
```

## See Also

[`mat3Multiply`](mat3Multiply.md) consumes the transpose to apply `mᵀ · v`; [`mat4Invert`](../../transforms/a-p/mat4Invert.md) computes a full 4x4 inverse.
