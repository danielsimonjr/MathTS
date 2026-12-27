# mat3MulVec

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
mat3MulVec(out: Out, m: In, v: In, outOff?: number, mOff?: number, vOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md) · [`quatRotate`](quatRotate.md)
<!-- END GENERATED -->

Applies a 3x3 column-major matrix to a 3-vector: `m · v`, in place.

## Details

- The matrix `m` is a nine-number flat array in **column-major** order; `v` is a 3-vector.
- Components are written at `outOff`; `out` can be the same array as `v`.
- All nine products are computed and three sums accumulated — allocation-free.
- `mat3MulVec(m, v)` computes `m · v` with `v` a column vector; for a transposed (row-vector) application transpose `m` first with `mat3Transpose`.

## Examples

### Basic Examples

```ts
const a = [1, 2, 3, 4, 5, 6, 7, 8, 10];
mat3MulVec([0, 0, 0], a, [1, 1, 1]); // => [12, 15, 19]
```

### Scope

```ts
mat3MulVec([0, 0, 0], [1, 2, 3, 4, 5, 6, 7, 8, 10], [1, 1, 1], 0); // same as above
const out = [7, 7, 7];
mat3MulVec(out, [1, 2, 3, 4, 5, 6, 7, 8, 10], [1, 0, 0]); // writes col 0 of m
out; // => [1, 2, 3]
```

## See Also

[`mat3Multiply`](mat3Multiply.md) composes matrices; [`mat3Inverse`](mat3Inverse.md) and [`mat3Transpose`](mat3Transpose.md) share the column-major flat layout.
