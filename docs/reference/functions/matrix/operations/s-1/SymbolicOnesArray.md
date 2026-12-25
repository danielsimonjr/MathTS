# SymbolicOnesArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
SymbolicOnesArray(dims: readonly number[]): ArrayDeltaExpr
```

**See Also:** [`Indexed`](../g-i/Indexed.md) · [`Matrices`](../m-n/Matrices.md) · [`MatrixSymbol`](../m-n/MatrixSymbol.md) · [`SymbolicDeltaProductArray`](SymbolicDeltaProductArray.md) · [`SymbolicIdentityArray`](SymbolicIdentityArray.md) · [`SymbolicZerosArray`](SymbolicZerosArray.md) · [`VectorSymbol`](../v-w/VectorSymbol.md) · [`Vectors`](../v-w/Vectors.md)
<!-- END GENERATED -->

Build the symbolic all-ones array of given dimensions.

## Details

- `SymbolicOnesArray(dims)` returns the `{ kind: 'ArrayDelta', groups: [] }` node — an all-ones array that carries no equality pattern.

## Options

- None.

## Examples

### Basic Examples

```ts
SymbolicOnesArray([2, 3]).groups.length; // => 0
```

## See Also

[`SymbolicIdentityArray`](SymbolicIdentityArray.md) carries a grouping and [`SymbolicZerosArray`](SymbolicZerosArray.md) inverts the fill.
