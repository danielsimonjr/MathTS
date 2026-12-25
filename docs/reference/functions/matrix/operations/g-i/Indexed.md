# Indexed

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
Indexed(array: PageArrayInput | SymbolicArrayExpr, index: ArrayIndexName | readonly ArrayIndexName[]): number | Complex | IndexedExpr | unknown[]
```

**See Also:** [`Matrices`](../m-n/Matrices.md) · [`MatrixSymbol`](../m-n/MatrixSymbol.md) · [`SymbolicDeltaProductArray`](../s-1/SymbolicDeltaProductArray.md) · [`SymbolicIdentityArray`](../s-1/SymbolicIdentityArray.md) · [`SymbolicOnesArray`](../s-1/SymbolicOnesArray.md) · [`SymbolicZerosArray`](../s-1/SymbolicZerosArray.md) · [`VectorSymbol`](../v-w/VectorSymbol.md) · [`Vectors`](../v-w/Vectors.md)
<!-- END GENERATED -->

Read one entry of an array, or build the indexed symbolic label.

## Details

- `Indexed(array, index)` returns the concrete entry for a numeric index — bounds-checked and rank-checked — or an `Indexed` symbolic node when the array or an index is symbolic.
- An index is a single position or a list; symbolic positions are non-empty strings. Symbolic reads of `ArrayZero` return `0`, and `ArrayDelta` returns `1` exactly when the read position satisfies the delta groups (an antisymmetric matrix's diagonal reads `0`).

## Options

- None.

## Examples

### Basic Examples

```ts
Indexed(
  [
    [1, 2],
    [3, 4],
  ],
  [1, 0]
); // => 3
```

### Scope

```ts
const A = ArraySymbol('A', [2, 2]);
String(Indexed(A, ['i', 'j'])); // => 'A[i,j]'
```

## See Also

[`ArraySymbol`](../a-b/ArraySymbol.md) builds the symbolic arrays and [`Span`](../s-1/Span.md) slices ranges instead of single entries.
