# FourierCosCoefficient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/fourier-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/fourier-series.ts)

**Surfaces:** functions export

**Usage**

```ts
FourierCosCoefficient(expr: string, t: string, n: string | number, options?: FourierSeriesOptions): string
```

**See Also:** [`FourierCosSeries`](FourierCosSeries.md) · [`FourierSinCoefficient`](FourierSinCoefficient.md) · [`FourierSinSeries`](../f-2/FourierSinSeries.md) · [`FourierTrigSeries`](../f-2/FourierTrigSeries.md)
<!-- END GENERATED -->

The coefficient of cos(n t) in the cosine series on [0, pi].

## Details

- `FourierCosCoefficient(expr, t, n, options?)` returns `(2/pi) * integral of f(t)*cos(n*t) dt`, with half of it for `n = 0`.
- `n` is a non-negative integer, or a name: with a name, the result holds for the integers `n >= 1` at which it is finite.
- `options.period` sets the period of the even extension (default `2*pi`).
- Throws NoClosedFormError when no rule applies.

## Examples

### Basic Examples

```ts
FourierCosCoefficient('t', 't', 1); // => '-4/pi'
FourierCosCoefficient('t^2', 't', 2); // => '1'
```

### Properties and Relations

```ts
FourierCosSeries('abs(t)', 't', 2); // => 'pi/2 - 4*cos(t)/pi'
```

## See Also

[`FourierCosSeries`](FourierCosSeries.md), [`FourierSinCoefficient`](FourierSinCoefficient.md), [`FourierTrigSeries`](../f-2/FourierTrigSeries.md).
