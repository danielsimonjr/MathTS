# kaiserBeta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/filter-design.ts)

**Surfaces:** functions export

**Usage**

```ts
kaiserBeta(a: number): number
```

**See Also:** [`buttap`](../b-2/buttap.md) · [`butter`](../b-2/butter.md) · [`filtic`](../f-1/filtic.md) · [`firwin`](../f-2/firwin.md) · [`kaiserAtten`](kaiserAtten.md) · [`lfilter`](../l/lfilter.md) · [`lfiltic`](../l/lfiltic.md) · [`sinc`](../s-1/sinc.md)
<!-- END GENERATED -->

Kaiser window shape parameter of an attenuation.

## Details

- `kaiserBeta(a)` returns the `beta` of a Kaiser window that reaches the attenuation `a` in dB (also the maximum passband ripple), matching `scipy.signal.kaiser_beta`.
- The result is 0 (a rectangular window) for `a <= 21`.
- A `NaN` argument returns `NaN`.

## Examples

### Basic Examples

```ts
kaiserBeta(65); // => 6.20426
```

## See Also

[`kaiserWindow`](kaiserWindow.md) takes the [`beta`](../../../statistics/probability-laws/b-w/beta.md) as its shape parameter.
