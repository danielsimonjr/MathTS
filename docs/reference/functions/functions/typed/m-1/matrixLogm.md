# matrixLogm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/matrix-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/matrix-functions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
matrixLogm(...args: unknown[]): DenseMatrix | SparseMatrix | number[][] | BridgeDenseMatrix | BridgeSparseMatrix
```

**See Also:** [`matrixExpm`](matrixExpm.md) · [`matrixSqrtm`](matrixSqrtm.md)
<!-- END GENERATED -->

Matrix logarithm in the class of the argument.

## Details

- `A` — Square matrix of any matrix kind.

## Examples

### Basic Examples

```ts
matrixLogm([
  [Math.E, 0],
  [0, Math.E],
]).toArray(); // => [[1, 0], [0, 1]]
```

## See Also

`matrixLog` is the array-form logarithm.
