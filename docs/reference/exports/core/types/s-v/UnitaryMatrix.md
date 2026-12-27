# UnitaryMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unitary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unitary.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
UnitaryMatrix(n: number, options: UnitaryMatrixOptions & { readonly real: true; }): number[][]
UnitaryMatrix(n: number, options?: UnitaryMatrixOptions): Complex[][]
UnitaryMatrix(matrix: UnitaryMatrixInput, options?: UnitaryMatrixOptions): Complex[][] | number[][]
```

**See Also:** [`UnitaryMatrixQ`](UnitaryMatrixQ.md)
<!-- END GENERATED -->

Generate a Haar-random unitary matrix, or project a matrix onto its unitary polar factor.

## Details

- `UnitaryMatrix(n)` generates an `n x n` unitary matrix from the Haar distribution through a deterministic seeded PRNG (`options.seed` keys the draw): the same seed always gives the same matrix.
- `options: { real: true }` generates a real orthogonal matrix returned as `number[][]`.
- `UnitaryMatrix(matrix)` computes the polar unitary factor `U` of an invertible square matrix `A = U P` by iterating `U <- (U + (U^-1)^dagger) / 2` to convergence (`options.tol` default `1e-13`, `options.maxIterations` default `100`).
- A non-integer or non-positive dimension throws `RangeError`; a singular or non-square input matrix throws.

## Examples

### Basic Examples

```ts
UnitaryMatrixQ(UnitaryMatrix(3, { seed: 7 })); // => true
```

### Scope

```ts
UnitaryMatrixQ(
  UnitaryMatrix([
    [2, 0],
    [0, 1],
  ])
); // => true
```

## See Also

[`UnitaryMatrixQ`](UnitaryMatrixQ.md), [`isUnit`](../../factory-substrate/c-r/isUnit.md), and [`toSI`](toSI.md).
