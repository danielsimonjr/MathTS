# VectorSymbol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
VectorSymbol(name: string, d: number, domain?: ArrayDomainName): ArraySymbolExpr
```

**See Also:** [`Indexed`](../g-i/Indexed.md) · [`Matrices`](../m-n/Matrices.md) · [`MatrixSymbol`](../m-n/MatrixSymbol.md) · [`SymbolicDeltaProductArray`](../s-1/SymbolicDeltaProductArray.md) · [`SymbolicIdentityArray`](../s-1/SymbolicIdentityArray.md) · [`SymbolicOnesArray`](../s-1/SymbolicOnesArray.md) · [`SymbolicZerosArray`](../s-1/SymbolicZerosArray.md) · [`Vectors`](Vectors.md)
<!-- END GENERATED -->

Build a named symbolic vector expression node.

## Details

- `VectorSymbol(name, d, domain?)` wraps `ArraySymbol` for a 1-D shape: the node carries the non-negative dimension `d` and the domain (`'Reals'`, `'Integers'`, or `'Complexes'`); an invalid `d` throws.

## Options

- None.

## Examples

### Basic Examples

```ts
const v = VectorSymbol('v', 3);
v.dims; // => [3]
```

## See Also

[`MatrixSymbol`](../m-n/MatrixSymbol.md) gives the 2-D variant, and [`Vectors`](Vectors.md) the domain descriptor.
