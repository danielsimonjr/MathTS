# Matrices

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
Matrices(dims: ArrayMatrixDimensions, domain?: ArrayDomainName, symmetry?: ArraySymmetryName): ArrayDomainSpec
```

**See Also:** [`Indexed`](../g-i/Indexed.md) · [`MatrixSymbol`](MatrixSymbol.md) · [`SymbolicDeltaProductArray`](../s-1/SymbolicDeltaProductArray.md) · [`SymbolicIdentityArray`](../s-1/SymbolicIdentityArray.md) · [`SymbolicOnesArray`](../s-1/SymbolicOnesArray.md) · [`SymbolicZerosArray`](../s-1/SymbolicZerosArray.md) · [`VectorSymbol`](../v-w/VectorSymbol.md) · [`Vectors`](../v-w/Vectors.md)
<!-- END GENERATED -->

Build the matrix-space domain descriptor with a membership test.

## Details

- `Matrices(dims, domain?, symmetry?)` is `Arrays` for a 2-D `dims`: it returns the `{ kind, dims, domain, symmetry, contains }` descriptor over square or rectangular matrix dimensions, and `contains` checks shape, domain, and the declared symmetry exactly as [`Arrays`](../a-b/Arrays.md) does.

## Options

- `domain` — `'Reals'`, `'Integers'`, or `'Complexes'` (default `'Reals'`).
- `symmetry` — `'None'`, `'Symmetric'`, `'Antisymmetric'`, or `'Hermitian'` (default `'None'`).

## Examples

### Basic Examples

```ts
Matrices([2, 2]).contains([
  [1, 2],
  [3, 4],
]); // => true
```

## See Also

[`Arrays`](../a-b/Arrays.md) takes the full rank list, and [`MatrixSymbol`](MatrixSymbol.md) builds the symbolic leaf.
