# condeig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/eigh-svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/eigh-svd.ts)

**Surfaces:** functions export

**Usage**

```ts
condeig(A: LinalgMatrixInput, options: CondeigOptions & { fullOutput: true; }): CondeigFullResult
condeig(A: LinalgMatrixInput, options?: CondeigOptions & { fullOutput?: false; }): number[]
condeig(A: LinalgMatrixInput, options?: CondeigOptions): number[] | CondeigFullResult
```

**See Also:** [`eigh`](../e-f/eigh.md) · [`eigsK`](../e-f/eigsK.md) · [`eigvalsh`](../e-f/eigvalsh.md) · [`gsvd`](../g-i/gsvd.md) · [`svdappend`](../s-2/svdappend.md) · [`svdsketch`](../s-2/svdsketch.md) · [`svdvals`](../s-3/svdvals.md)
<!-- END GENERATED -->

Per-eigenvalue condition numbers of a general square matrix.

## Details

- `condeig(A, options?)` computes `1 / |yᴴ x|` for each eigenpair of a square matrix, where `x` and `y` are the right and left eigenvectors normalized to unit length, so the value measures how strongly the eigenpair responds to perturbation.
- By default it returns the condition numbers in the order of the eigenvalues. With `{ fullOutput: true }` it returns `{ values, vectors, vectorsIm, conditionNumbers }` in one pass.

## Options

- `options.fullOutput` — return the eigenvalues, both vector sets, and the condition numbers together when `true` (default `false`).

## Examples

### Basic Examples

```ts
condeig([
  [2, 1],
  [1, 2],
]); // => [1, 1]
```

### Scope

```ts
condeig(
  [
    [2, 1],
    [0, 2],
  ],
  { fullOutput: true }
).conditionNumbers[0]; // => Infinity
```

## See Also

[`conde`](conde.md) gives one scalar for the whole matrix, and [`eigvals`](../e-f/eigvals.md) lists the eigenvalues these numbers pair with.
