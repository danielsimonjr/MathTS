# createSmaller

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/bridge/matrix-factories/ordering/smaller.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/bridge/matrix-factories/ordering/smaller.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createSmaller(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `smaller` typed function (strict less-than test).

## Details

- Takes a scope with dependencies `typed`, `config`, `bignumber`, `matrix`, `DenseMatrix`, and `SparseMatrix`.
- The produced `smaller` returns `true` when `x < y` beyond the configured tolerance, element-wise for matrices.

## Examples

### Basic Examples

```ts
const config = { relTol: 1e-12, absTol: 1e-15 };
const smaller = createSmaller({ typed, config, bignumber, matrix, DenseMatrix, SparseMatrix });
smaller(2, 3); // => true
smaller(6, 1); // => false
```

## See Also

[`createLarger`](createLarger.md), [`createSmallerEq`](createSmallerEq.md), and [`createCompare`](createCompare.md).
