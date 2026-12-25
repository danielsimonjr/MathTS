# expm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/linear-algebra/named.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/linear-algebra/named.ts)

**Surfaces:** compat `create(all)`

**Usage**

```ts
expm(...args: unknown[]): unknown
```

<!-- END GENERATED -->

Compute the matrix exponential, exp(A).

## Details

- The input is an array, a DenseMatrix or a SparseMatrix; the result is a Matrix — a SparseMatrix for a sparse input, a DenseMatrix otherwise.
- The input must be square: a non-square input raises `Matrix must be square (size: [1, 2])`.
- The computation is the mathjs 15.3.0 `expm` ported statement for statement: the infinity-norm parameter search of Higham's scaling-and-squaring Padé scheme, with the error estimate at tolerance 1e-15. A norm that leaves no acceptable parameters raises `Could not find acceptable parameters to compute the matrix exponential (try increasing maxSearchSize in expm.js)`.
- A sparse input returns its dense result rebuilt as a SparseMatrix.

## Examples

```ts
const { expm } = compat;
expm([
  [1, 0],
  [0, 0],
]).toArray(); // => [[2.7182818284590424, 0], [0, 1]]
```

```ts
const { expm } = compat;
expm([
  [1, 1],
  [1, 0],
]).toArray(); // => [[3.7982457297711996, 2.014322733458318], [2.014322733458318, 1.78392299631288]]
```

## See Also

[`sqrtm`](../../../functions/factories/s-t/sqrtm.md) is the matrix square root, and [`inv`](../../../functions/factories/i-l/inv.md) and [`lup`](../../../functions/factories/i-l/lup.md) are the other compat linear-algebra entry points with pages.
