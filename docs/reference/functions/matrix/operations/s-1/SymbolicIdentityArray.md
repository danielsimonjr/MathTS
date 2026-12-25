# SymbolicIdentityArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
SymbolicIdentityArray(dims: readonly number[]): ArrayDeltaExpr
```

**See Also:** [`Indexed`](../g-i/Indexed.md) · [`Matrices`](../m-n/Matrices.md) · [`MatrixSymbol`](../m-n/MatrixSymbol.md) · [`SymbolicDeltaProductArray`](SymbolicDeltaProductArray.md) · [`SymbolicOnesArray`](SymbolicOnesArray.md) · [`SymbolicZerosArray`](SymbolicZerosArray.md) · [`VectorSymbol`](../v-w/VectorSymbol.md) · [`Vectors`](../v-w/Vectors.md)
<!-- END GENERATED -->

Build the symbolic identity (index-equal) array for paired axes.

## Details

- `SymbolicIdentityArray(dims)` returns the delta node with `dims = [d..., d...]`, holding `1` exactly where the paired axes agree — the algebraic identity matrix generalized to any rank.

## Options

- None.

## Examples

### Basic Examples

```ts
SymbolicIdentityArray([2]).kind; // => 'ArrayDelta'
```

## See Also

[`SymbolicDeltaProductArray`](SymbolicDeltaProductArray.md) builds the general grouping, and [`SymbolicOnesArray`](SymbolicOnesArray.md) and [`SymbolicZerosArray`](SymbolicZerosArray.md) fill everything.
