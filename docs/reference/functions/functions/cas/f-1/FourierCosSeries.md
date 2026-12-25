# FourierCosSeries

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/fourier-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/fourier-series.ts)

**Surfaces:** functions export

**Usage**

```ts
FourierCosSeries(expr: string, t: string, n: number, options?: FourierSeriesOptions): string
```

**See Also:** [`FourierCosCoefficient`](FourierCosCoefficient.md) · [`FourierSinCoefficient`](FourierSinCoefficient.md) · [`FourierSinSeries`](../f-2/FourierSinSeries.md) · [`FourierTrigSeries`](../f-2/FourierTrigSeries.md)
<!-- END GENERATED -->

The cosine series of an expression on [0, pi].

## Details

- `FourierCosSeries(expr, t, n, options?)` returns the trigonometric partial sum over the cosine modes 1 to `n`, lowest frequency first, plus the constant term.
- `options.period` sets the period of the even extension (default `2*pi`).
- Throws NoClosedFormError when no rule applies.

## Examples

### Basic Examples

```ts
FourierCosSeries('abs(t)', 't', 2); // => 'pi/2 - 4*cos(t)/pi'
```

## See Also

[`FourierCosCoefficient`](FourierCosCoefficient.md), [`FourierSinSeries`](../f-2/FourierSinSeries.md), [`FourierTrigSeries`](../f-2/FourierTrigSeries.md).
