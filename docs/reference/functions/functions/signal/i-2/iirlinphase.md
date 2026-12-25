# iirlinphase

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/halfband-iir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/halfband-iir.ts)

**Surfaces:** functions export

**Usage**

```ts
iirlinphase(opts: Omit<HalfbandIirOptions, 'designMethod'>): HalfbandIir
```

**See Also:** [`designHalfbandIIR`](../d-1/designHalfbandIIR.md)
<!-- END GENERATED -->

Half-band IIR filter with a nearly linear phase.

## Details

- `iirlinphase(opts)` is the `'quasilinphase'` method of `designHalfbandIIR` under the MATLAB design-method name `'iirlinphase'`.

## Examples

### Basic Examples

```ts
iirlinphase({ transitionWidth: 0.1, stopbandAttenuation: 80 }).filter.filterOrder; // => 75
```

## See Also

[`designHalfbandIIR`](../d-1/designHalfbandIIR.md) names the method itself.
