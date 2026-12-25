# MatrixSymbol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
MatrixSymbol(name: string, dims: ArrayMatrixDimensions, domain?: ArrayDomainName, symmetry?: ArraySymmetryName): ArraySymbolExpr
```

**See Also:** [`Indexed`](../i-j/Indexed.md) · [`Matrices`](Matrices.md) · [`SymbolicDeltaProductArray`](../s-1/SymbolicDeltaProductArray.md) · [`SymbolicIdentityArray`](../s-1/SymbolicIdentityArray.md) · [`SymbolicOnesArray`](../s-1/SymbolicOnesArray.md) · [`SymbolicZerosArray`](../s-1/SymbolicZerosArray.md) · [`VectorSymbol`](../v-w/VectorSymbol.md) · [`Vectors`](../v-w/Vectors.md)
<!-- END GENERATED -->

Build a named symbolic matrix expression node.

## Details

- `MatrixSymbol(name, dims, domain?, symmetry?)` is `ArraySymbol` for a matrix: it validates the 2-D `dims` (a number `n` means the square pair `[n, n]`), so the node carries `kind: 'ArraySymbol'`, `domain`, and `symmetry` like every symbolic array leaf.

## Options

- `domain` — `'Reals'`, `'Integers'`, or `'Complexes'` (default `'Reals'`).
- `symmetry` — `'None'`, `'Symmetric'`, `'Antisymmetric'`, or `'Hermitian'` (default `'None'`).

## Examples

### Basic Examples

```ts
const M = MatrixSymbol('M', 2);
M.dims; // => [2, 2]
```

## See Also

[`ArraySymbol`](../a-b/ArraySymbol.md) gives the general rank and [`VectorSymbol`](../v-w/VectorSymbol.md) the vector variant.
