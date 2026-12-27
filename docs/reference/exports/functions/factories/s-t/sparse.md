# sparse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/conversions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sparse(data: DenseMatrix | SparseMatrix, datatype?: undefined): SparseMatrix
sparse(data?: unknown, datatype?: string): BridgeMatrix
sparse(data?: unknown, datatype?: string): BridgeMatrix | SparseMatrix
```

**See Also:** [`bigint`](../a-c/bigint.md) · [`bignumber`](../a-c/bignumber.md) · [`boolean`](../a-c/boolean.md) · [`complex`](../a-c/complex.md) · [`fraction`](../d-h/fraction.md) · [`matrix`](../m-r/matrix.md) · [`number`](../m-r/number.md) · [`string`](string.md)
<!-- END GENERATED -->

Build a sparse matrix from data, a format and a datatype.

## Details

- `sparse()` builds the empty sparse matrix; `sparse('sparse')` names an empty matrix of a datatype; `sparse(data)` and `sparse(data, datatype)` build with the entries converted to the datatype.
- A string first argument together with a datatype throws (`a datatype string takes no second argument`), as mathjs has no `string, string` form.
- A `matrix()` result converts through `SparseMatrix.fromDense`, a native sparse matrix clones, and the result is the boxed sparse storage the factory layer reads.

## Examples

### Basic Examples

```ts
sparse([
  [1, 2],
  [3, 4],
]).toArray(); // => [[1,2],[3,4]]
sparse().toArray(); // => []
sparse([[1, 2]], 'number').toArray(); // => [[1,2]]
```

## See Also

[`matrix`](../m-r/matrix.md) is the general builder, and [`slu`](slu.md) consumes the sparse storage directly.
