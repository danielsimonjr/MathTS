# createLarger

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/bridge/matrix-factories/ordering/larger.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/bridge/matrix-factories/ordering/larger.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createLarger(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `larger` typed function (strict greater-than test).

## Details

- Takes a scope with dependencies `typed`, `config`, `bignumber`, `matrix`, `DenseMatrix`, and `SparseMatrix`.
- The produced `larger` returns `true` when `x > y` beyond the configured tolerance, element-wise for matrices.

## Examples

### Basic Examples

```ts
const config = { relTol: 1e-12, absTol: 1e-15 };
const larger = createLarger({ typed, config, bignumber, matrix, DenseMatrix, SparseMatrix });
larger(6, 1); // => true
larger(2, 3); // => false
```

## See Also

[`createSmaller`](createSmaller.md), [`createSmallerEq`](createSmallerEq.md), and [`createCompare`](createCompare.md).
