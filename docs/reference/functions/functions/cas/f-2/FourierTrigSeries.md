# FourierTrigSeries

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/fourier-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/fourier-series.ts)

**Surfaces:** functions export

**Usage**

```ts
FourierTrigSeries(expr: string, t: string, n: number, options?: FourierSeriesOptions): string
```

**See Also:** [`FourierCosCoefficient`](../f-1/FourierCosCoefficient.md) · [`FourierCosSeries`](../f-1/FourierCosSeries.md) · [`FourierSinCoefficient`](../f-1/FourierSinCoefficient.md) · [`FourierSinSeries`](FourierSinSeries.md)
<!-- END GENERATED -->

The full trigonometric series of an expression.

## Details

- `FourierTrigSeries(expr, t, n, options?)` returns the partial sum over the sine and cosine modes 1 to `n`, lowest frequency first, plus the constant term.
- `options.period` sets the period (default `2*pi`).
- Throws NoClosedFormError when no rule applies.

## Examples

### Basic Examples

```ts
FourierTrigSeries('t', 't', 2); // => '2*sin(t) - sin(2*t)'
```

## See Also

[`FourierCosSeries`](../f-1/FourierCosSeries.md), [`FourierSinSeries`](FourierSinSeries.md), [`FourierCosCoefficient`](../f-1/FourierCosCoefficient.md).
