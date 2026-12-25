# FourierSinSeries

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/fourier-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/fourier-series.ts)

**Surfaces:** functions export

**Usage**

```ts
FourierSinSeries(expr: string, t: string, n: number, options?: FourierSeriesOptions): string
```

**See Also:** [`FourierCosCoefficient`](../f-1/FourierCosCoefficient.md) · [`FourierCosSeries`](../f-1/FourierCosSeries.md) · [`FourierSinCoefficient`](../f-1/FourierSinCoefficient.md) · [`FourierTrigSeries`](FourierTrigSeries.md)
<!-- END GENERATED -->

The sine series of an expression on [0, pi].

## Details

- `FourierSinSeries(expr, t, n, options?)` returns the trigonometric partial sum over the sine modes 1 to `n`, lowest frequency first.
- `options.period` sets the period of the odd extension (default `2*pi`).
- Throws NoClosedFormError when no rule applies.

## Examples

### Basic Examples

```ts
FourierSinSeries('1', 't', 2); // => '4*sin(t)/pi'
```

## See Also

[`FourierSinCoefficient`](../f-1/FourierSinCoefficient.md), [`FourierCosSeries`](../f-1/FourierCosSeries.md), [`FourierTrigSeries`](FourierTrigSeries.md).
