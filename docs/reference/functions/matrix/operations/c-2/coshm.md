# coshm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/matrix-function/hyperbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/matrix-function/hyperbolic.ts)

**Surfaces:** functions export

**Usage**

```ts
coshm(A: readonly (readonly number[])[]): number[][]
coshm(A: ComplexOrRealMatrixInput): number[][] | Complex[][]
```

**See Also:** [`sinhm`](../s-1/sinhm.md) · [`tanhm`](../t-u/tanhm.md) · [`tanm`](../t-u/tanm.md)
<!-- END GENERATED -->

Matrix hyperbolic cosine, `cosh(A)`.

## Details

- `coshm(A)` computes the matrix function `cosh(A) = (exp(A) + exp(-A))/2` by scaling-and-squaring of the exponential, real or complex.
- A diagonalizable-check routes complex inputs through their real form; the result shape matches the input.

## Options

- None.

## Examples

### Basic Examples

```ts
coshm([
  [0, 0],
  [0, 0],
]); // => [[1, 0], [0, 1]]
```

### Scope

```ts
const r = coshm([
  [2, 0],
  [0, 3],
]);
r[0][0]; // => 3.7621956910836314
r[1][1]; // => 10.067661995777765
```

## See Also

[`sinhm`](../s-1/sinhm.md) pairs with it (`coshm(A)·A? ...`), and `expm` in the bridge category gives the matrix exponential.
