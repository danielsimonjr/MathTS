# Vectors

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
Vectors(d: number, domain?: ArrayDomainName): ArrayDomainSpec
```

**See Also:** [`Indexed`](../g-i/Indexed.md) · [`Matrices`](../m-n/Matrices.md) · [`MatrixSymbol`](../m-n/MatrixSymbol.md) · [`SymbolicDeltaProductArray`](../s-1/SymbolicDeltaProductArray.md) · [`SymbolicIdentityArray`](../s-1/SymbolicIdentityArray.md) · [`SymbolicOnesArray`](../s-1/SymbolicOnesArray.md) · [`SymbolicZerosArray`](../s-1/SymbolicZerosArray.md) · [`VectorSymbol`](VectorSymbol.md)
<!-- END GENERATED -->

Build the vector-space domain descriptor with a membership test.

## Details

- `Vectors(d, domain?)` is `Arrays([d], domain)`: the descriptor carries `dims = [d]` and `contains(value)` checks the length, finiteness, and the domain's reality/integer requirements — see [`Arrays`](../a-b/Arrays.md).

## Options

- `domain` — `'Reals'`, `'Integers'`, or `'Complexes'` (default `'Reals'`).

## Examples

### Basic Examples

```ts
Vectors(2).contains([1, 2]); // => true
```

## See Also

[`VectorSymbol`](VectorSymbol.md) builds the symbolic leaf and [`Matrices`](../m-n/Matrices.md) the 2-D one.
