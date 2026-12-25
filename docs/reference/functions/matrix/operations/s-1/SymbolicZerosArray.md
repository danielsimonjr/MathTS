# SymbolicZerosArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
SymbolicZerosArray(dims: readonly number[]): ArrayZeroExpr
```

**See Also:** [`Indexed`](../g-i/Indexed.md) · [`Matrices`](../m-n/Matrices.md) · [`MatrixSymbol`](../m-n/MatrixSymbol.md) · [`SymbolicDeltaProductArray`](SymbolicDeltaProductArray.md) · [`SymbolicIdentityArray`](SymbolicIdentityArray.md) · [`SymbolicOnesArray`](SymbolicOnesArray.md) · [`VectorSymbol`](../v-w/VectorSymbol.md) · [`Vectors`](../v-w/Vectors.md)
<!-- END GENERATED -->

Build the symbolic all-zero array of given dimensions.

## Details

- `SymbolicZerosArray(dims)` returns the `{ kind: 'ArrayZero', dims }` node that absorbs every product.

## Options

- None.

## Examples

### Basic Examples

```ts
SymbolicZerosArray([2, 2]).kind; // => 'ArrayZero'
```

## See Also

[`SymbolicOnesArray`](SymbolicOnesArray.md) is the opposite fill and [`ArraySimplify`](../a-b/ArraySimplify.md) absorbs this node.
