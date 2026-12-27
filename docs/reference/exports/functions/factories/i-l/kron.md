# kron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-03.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-03.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
kron(left: readonly unknown[], right: readonly unknown[]): unknown[]
kron(left: readonly unknown[] | KronMatrixOperand, right: readonly unknown[] | KronMatrixOperand): unknown[] | BridgeMatrix
```

**See Also:** [`count`](../a-c/count.md) · [`det`](../d-h/det.md) · [`diag`](../d-h/diag.md) · [`identity`](identity.md) · [`matrixFromColumns`](../m-r/matrixFromColumns.md) · [`matrixFromFunction`](../m-r/matrixFromFunction.md) · [`matrixFromRows`](../m-r/matrixFromRows.md) · [`ones`](../m-r/ones.md)
<!-- END GENERATED -->

Kronecker product of two arrays or matrices.

## Details

- `kron(A, B)` pairs every entry of `A` with every entry of `B`, so an `m × n` and a `p × q` pair give an `mp × nq` result; the result keeps the storage of the operands.
- An array in gives an array out, a matrix in a matrix.

## Examples

### Basic Examples

```ts
kron([[1, 2]], [[3], [4]]); // => [[3,6],[4,8]]
```

### Applications

Repeat a linear measurement on two independent pairs of inputs by taking the product with the identity.

```ts
kron(
  [
    [1, 0],
    [0, 1],
  ],
  [[2, 3]]
); // => [[2, 3, 0, 0], [0, 0, 2, 3]]
```

## See Also

[`dotMultiply`](../d-h/dotMultiply.md) is the entry-wise product at the same shapes, and [`matrixFromRows`](../m-r/matrixFromRows.md) assembles rows of a product directly.
