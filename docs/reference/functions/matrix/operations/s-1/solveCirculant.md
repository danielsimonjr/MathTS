# solveCirculant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/structured-solve/circulant-toeplitz.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/structured-solve/circulant-toeplitz.ts)

**Surfaces:** functions export

**Usage**

```ts
solveCirculant(c: readonly number[], b: readonly number[], options?: SolveCirculantOptions): number[]
solveCirculant(c: readonly number[], b: readonly (readonly number[])[], options?: SolveCirculantOptions): number[][]
solveCirculant(c: NestedScalars, b: NestedScalars, options?: SolveCirculantOptions): NestedRealOrComplex
```

**See Also:** [`matmulToeplitz`](../m-n/matmulToeplitz.md) · [`solvehBanded`](solvehBanded.md)
<!-- END GENERATED -->

Solve `C·x = b` for the circulant matrix of first column `c`.

## Details

- `solveCirculant(c, b, options?)` divides in Fourier space: the solution multiplies the spectrum of `b` by the inverse spectrum of `c`, with `caxis`, `baxis`, `outaxis` naming the vector axes when `c` and `b` stack collections, and the remaining axes broadcast.
- `options.singular: 'lstsq'` least-squares-solves near-singular circulants instead of throwing; `options.tol` sets the zero-spectrum threshold (default scaled machine epsilon).

## Options

- `options.singular` — `'raise'` (default) or `'lstsq'`.
- `options.tol` — zero threshold of the spectrum.
- `options.caxis`, `options.baxis`, `options.outaxis` — which axes carry the vectors.

## Examples

### Basic Examples

```ts
const x = solveCirculant([2, 2, 4], [1, 2, 3]);
x[0]; // => 0.75
x[1]; // => -0.25
x[2]; // => 0.25
```

## See Also

[`matmulToeplitz`](../m-n/matmulToeplitz.md) multiplies the Toeplitz family, and [`solvehBanded`](solvehBanded.md) the banded SPD family.
