# SymbolicDeltaProductArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
SymbolicDeltaProductArray(dims: readonly number[], groups: readonly (readonly number[])[]): ArrayDeltaExpr
```

**See Also:** [`Indexed`](../g-i/Indexed.md) · [`Matrices`](../m-n/Matrices.md) · [`MatrixSymbol`](../m-n/MatrixSymbol.md) · [`SymbolicIdentityArray`](SymbolicIdentityArray.md) · [`SymbolicOnesArray`](SymbolicOnesArray.md) · [`SymbolicZerosArray`](SymbolicZerosArray.md) · [`VectorSymbol`](../v-w/VectorSymbol.md) · [`Vectors`](../v-w/Vectors.md)
<!-- END GENERATED -->

Build the delta array of grouped equal-index patterns.

## Details

- `SymbolicDeltaProductArray(dims, groups)` returns the `{ kind: 'ArrayDelta', dims, groups }` node holding `1` exactly where, inside every group, all axes carry one index; empty groups drop out and every axis may sit in one group only.

## Options

- None.

## Examples

### Basic Examples

```ts
typeof SymbolicDeltaProductArray([2, 2], [[0, 1]]); // => 'object'
```

## See Also

[`SymbolicIdentityArray`](SymbolicIdentityArray.md) is the identity special case and [`ArraySymbol`](../a-b/ArraySymbol.md) the generic leaf.
