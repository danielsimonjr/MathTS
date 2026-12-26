# sinm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/complex-matrix-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/complex-matrix-functions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sinm(AInput: NativeMatrixInput<number[][]>): ComplexMatrix
```

**See Also:** [`complexCos`](../c-1/complexCos.md) · [`complexSin`](../c-1/complexSin.md) · [`cosm`](../c-1/cosm.md) · [`funm`](../f-2/funm.md)
<!-- END GENERATED -->

Matrix sine of a real square matrix.

## Details

- `sinm(A)` evaluates `sin(A)` through `funm` with the analytic trig derivatives, returning a complex matrix when the spectrum demands.
- Confluent Hermite interpolation covers repeated eigenvalues machine-precisely; the function throws rather than fabricating values where `sin` is singular.

## Examples

### Basic Examples

The skew generator matrix gives a scalar multiple of the identity:

```ts
sinm([
  [0, Math.PI / 2],
  [-Math.PI / 2, 0],
]).re; // => [[0, 2.3012989023072947], [-2.3012989023072947, 0]]
```

## See Also

[`cosm`](../c-1/cosm.md) is the cosine counterpart, and [`funm`](../f-2/funm.md) carries arbitrary analytic functions.
