# FourierSinCoefficient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/fourier-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/fourier-series.ts)

**Surfaces:** functions export

**Usage**

```ts
FourierSinCoefficient(expr: string, t: string, n: string | number, options?: FourierSeriesOptions): string
```

**See Also:** [`FourierCosCoefficient`](FourierCosCoefficient.md) · [`FourierCosSeries`](FourierCosSeries.md) · [`FourierSinSeries`](../f-2/FourierSinSeries.md) · [`FourierTrigSeries`](../f-2/FourierTrigSeries.md)
<!-- END GENERATED -->

The coefficient of sin(n t) in the sine series on [0, pi].

## Details

- `FourierSinCoefficient(expr, t, n, options?)` returns `(2/pi) * integral of f(t)*sin(n*t) dt`.
- `n` is a positive integer, or a name: with a name, the result holds for the integers `n >= 1` at which it is finite.
- `options.period` sets the period of the odd extension (default `2*pi`).
- Throws NoClosedFormError when no rule applies.

## Examples

### Basic Examples

```ts
FourierSinCoefficient('t', 't', 1); // => '2'
```

## See Also

[`FourierSinSeries`](../f-2/FourierSinSeries.md), [`FourierCosCoefficient`](FourierCosCoefficient.md), [`FourierTrigSeries`](../f-2/FourierTrigSeries.md).
