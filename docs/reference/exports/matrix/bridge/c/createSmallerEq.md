# createSmallerEq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/bridge/matrix-factories/ordering/smallerEq.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/bridge/matrix-factories/ordering/smallerEq.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createSmallerEq(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `smallerEq` typed function (less-than-or-equal test).

## Details

- Takes a scope with dependencies `typed`, `config`, `matrix`, `DenseMatrix`, and `SparseMatrix`.
- The produced `smallerEq` returns `true` when `x <= y` within the configured `relTol`/`absTol`, element-wise for matrices.

## Examples

### Basic Examples

```ts
const config = { relTol: 1e-12, absTol: 1e-15 };
const smallerEq = createSmallerEq({ typed, config, matrix, DenseMatrix, SparseMatrix });
smallerEq(7, 7); // => true
smallerEq(8, 7); // => false
```

## See Also

[`createLarger`](createLarger.md), [`createSmaller`](createSmaller.md), and [`createCompare`](createCompare.md).
