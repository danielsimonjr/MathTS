# aslinearoperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/linear-operator.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/linear-operator.ts)

**Surfaces:** functions export

**Usage**

```ts
aslinearoperator(A: LinearOperatorLike): LinearOperator
```

**See Also:** [`isLinearOperator`](../g-i/isLinearOperator.md)
<!-- END GENERATED -->

Wrap a matrix or operator in a `LinearOperator` object.

## Details

- `aslinearoperator(A)` returns a `LinearOperator` with `shape`, `matvec(x)`, and `rmatvec(x)` methods that apply `A` and `A†` (the transpose for real inputs) to a vector.
- A `LinearOperator` input returns unchanged; a `DenseMatrix` converts through its flat row-major buffer; other inputs parse as sparse CSR components.
- [`isLinearOperator`](../g-i/isLinearOperator.md) is the matching brand test.

## Options

- None.

## Examples

### Basic Examples

```ts
aslinearoperator([
  [2, 0],
  [0, 3],
]).matvec([1, 1]); // => [2, 3]
```

### Scope

```ts
aslinearoperator([
  [2, 0],
  [0, 3],
]).rmatvec([5, 7]); // => [10, 21]
```

## See Also

[`isLinearOperator`](../g-i/isLinearOperator.md) tests the brand, and [`lobpcg`](../j-l/lobpcg.md), [`bicg`](bicg.md), and [`lsqr`](../j-l/lsqr.md) accept operators of this shape.
