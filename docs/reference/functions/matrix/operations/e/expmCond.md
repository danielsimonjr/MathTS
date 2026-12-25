# expmCond

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/matrix-function/expm-frechet.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/matrix-function/expm-frechet.ts)

**Surfaces:** functions export

**Usage**

```ts
expmCond(A: LinalgMatrixInput): number
```

**See Also:** [`expmFrechet`](expmFrechet.md)
<!-- END GENERATED -->

Condition number estimate for the matrix exponential.

## Details

- `expmCond(A)` returns the relative condition number of `A ↦ expm(A)` in the Frobenius norm: it evaluates the Fréchet derivative of `expm` at `A` in every unit direction and takes the ratio `‖L_exp‖_F · ‖A‖_F / ‖expm(A)‖_F`.
- The estimate is exact up to the SVD roundoff; the cost is one scaling-Pade-squaring solve per entry.

## Options

- None.

## Examples

### Basic Examples

```ts
expmCond([
  [0, 0],
  [0, 0],
]); // => 0
```

## See Also

[`expmFrechet`](expmFrechet.md) computes the derivative action for given direction `E`.
