# blockDiag

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-special-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-special-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
blockDiag(...blocks: ReadonlyArray<ReadonlyArray<readonly number[]>>): number[][]
```

**See Also:** [`HadamardMatrix`](HadamardMatrix.md) · [`dftMatrix`](dftMatrix.md) · [`fiedlerMatrix`](fiedlerMatrix.md) · [`hadamardMatrix`](hadamardMatrix-2.md) · [`hankelMatrix`](hankelMatrix.md) · [`helmertMatrix`](helmertMatrix.md) · [`hilbertMatrix`](hilbertMatrix.md) · [`invHilbertMatrix`](invHilbertMatrix.md)
<!-- END GENERATED -->

Block-diagonal matrix assembled from a list of (possibly rectangular) blocks.

## Details

- Places each block along the diagonal, zero elsewhere.
- The result has `sum(rows)` rows and `sum(cols)` columns.

## Examples

### Basic Examples

```ts
blockDiag([[1, 2]], [[3]]); // => [[1, 2, 0], [0, 0, 3]]
```

## See Also

[`khatriRao`](khatriRao.md), [`diag`](../../factories/d-h/diag.md), and [`zeros`](../../factories/u-z/zeros.md).
