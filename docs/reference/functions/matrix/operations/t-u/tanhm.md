# tanhm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/matrix-function/hyperbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/matrix-function/hyperbolic.ts)

**Surfaces:** functions export

**Usage**

```ts
tanhm(A: readonly (readonly number[])[]): number[][]
tanhm(A: ComplexOrRealMatrixInput): number[][] | Complex[][]
```

**See Also:** [`coshm`](../c-2/coshm.md) · [`sinhm`](../s-1/sinhm.md) · [`tanm`](tanm.md)
<!-- END GENERATED -->

Matrix hyperbolic tangent, `tanh(A)`.

## Details

- `tanhm(A)` computes `tanh(A) = (exp(A) - exp(-A)) / (exp(A) + exp(-A))` as the rational quotient of the two exponential means, through the real form (like `coshm`), real or complex.

## Options

- None.

## Examples

### Basic Examples

```ts
tanhm([
  [2, 0],
  [0, 3],
])[0][0]; // => 0.964027580075817
```

## See Also

[`coshm`](../c-2/coshm.md) and [`sinhm`](../s-1/sinhm.md) are the pieces of the same quotient.
