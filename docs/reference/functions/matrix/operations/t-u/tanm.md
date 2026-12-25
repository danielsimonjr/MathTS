# tanm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/matrix-function/hyperbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/matrix-function/hyperbolic.ts)

**Surfaces:** functions export

**Usage**

```ts
tanm(A: readonly (readonly number[])[]): number[][]
tanm(A: ComplexOrRealMatrixInput): number[][] | Complex[][]
```

**See Also:** [`coshm`](../c-2/coshm.md) · [`sinhm`](../s-1/sinhm.md) · [`tanhm`](tanhm.md)
<!-- END GENERATED -->

Matrix tangent, `tan(A)`.

## Details

- `tanm(A)` computes the matrix tangent through the real form of `i·A`: the block exponential of `[[0, -A], [A, 0]]` gives `[[cos, -sin], [sin, cos]]`, and the sine over cosine blocks returns the result (real or complex).

## Options

- None.

## Examples

### Basic Examples

```ts
tanm([
  [0, 0],
  [0, 0],
]); // => [[0, 0], [0, 0]]
```

## See Also

[`tanhm`](tanhm.md) is the hyperbolic sibling and `expm` the underlying engine.
