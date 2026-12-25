# sinhm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/matrix-function/hyperbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/matrix-function/hyperbolic.ts)

**Surfaces:** functions export

**Usage**

```ts
sinhm(A: readonly (readonly number[])[]): number[][]
sinhm(A: ComplexOrRealMatrixInput): number[][] | Complex[][]
```

**See Also:** [`coshm`](../c-2/coshm.md) · [`tanhm`](../t-u/tanhm.md) · [`tanm`](../t-u/tanm.md)
<!-- END GENERATED -->

Matrix hyperbolic sine, `sinh(A)`.

## Details

- `sinhm(A)` computes the matrix function `sinh(A) = (exp(A) - exp(-A))/2` through the real form (like [`coshm`](../c-2/coshm.md)), real or complex.

## Options

- None.

## Examples

### Basic Examples

```ts
sinhm([
  [0, 0],
  [0, 0],
]); // => [[0, 0], [0, 0]]
```

### Scope

```ts
sinhm([
  [2, 0],
  [0, 3],
])[1][1]; // => 10.017874927409903
```

## See Also

[`coshm`](../c-2/coshm.md) is the companion function and `expm` in the bridge category the underlying exponential.
