# mat3Multiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
mat3Multiply(out: Out, a: In, b: In, outOff?: number, aOff?: number, bOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md) · [`quatRotate`](quatRotate.md)
<!-- END GENERATED -->

Adds two 3x3 column-major matrices' products in one pass: computes `a · b` for column-major flat arrays.

## Details

- Inputs and output are nine-number flat arrays in **column-major** order: elements `0–2` are the first column.
- Elements are written at `outOff`; `out` can be the same array as an input.
- Column `j` of the product is `a · column j of b`; reads and writes stay allocation-free.
- For the row-major arrays used elsewhere in the package, transpose each factor first, or use the `DenseMatrix.multiply` path.

## Examples

### Basic Examples

```ts
const i3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const a = [1, 2, 3, 4, 5, 6, 7, 8, 10];
mat3Multiply([0, 0, 0, 0, 0, 0, 0, 0, 0], i3, a); // => [1, 2, 3, 4, 5, 6, 7, 8, 10]
```

### Scope

```ts
const s = [2, 0, 0, 0, 2, 0, 0, 0, 2];
const b = [1, 2, 3, 4, 5, 6, 7, 8, 10];
mat3Multiply([0, 0, 0, 0, 0, 0, 0, 0, 0], s, b); // => [2, 4, 6, 8, 10, 12, 14, 16, 20]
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

## See Also

[`mat3MulVec`](mat3MulVec.md) applies the product to a vector; [`mat3Inverse`](mat3Inverse.md) and [`mat3Transpose`](mat3Transpose.md) share the layout.
