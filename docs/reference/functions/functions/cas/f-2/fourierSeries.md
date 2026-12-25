# fourierSeries

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
fourierSeries(expr: string, varName: string, n: number): { a0: f64; an: f64[]; bn: f64[] }
```

**See Also:** [`inverseLaplace`](../i-1/inverseLaplace.md) · [`inverseLaplaceTransform`](../i-1/inverseLaplaceTransform-2.md) · [`laplace`](../j-l/laplace.md) · [`zTransform`](../t-z/zTransform-2.md)
<!-- END GENERATED -->

Fourier coefficients of a periodic function.

## Details

- `fourierSeries(expr, t, n)` computes the Fourier coefficients of the expression on one period: `{ a0, an, bn }`, with `n` cosine coefficients `an` and sine coefficients `bn` as numbers.
- It is the coefficient form behind `FourierTrigSeries`.

## Examples

### Basic Examples

```ts
fourierSeries('t', 't', 2).bn; // => [1.9999934202594047, -0.999986840492831]
```

## See Also

[`FourierTrigSeries`](FourierTrigSeries.md), [`FourierCosSeries`](../f-1/FourierCosSeries.md), [`FourierSinSeries`](FourierSinSeries.md).
