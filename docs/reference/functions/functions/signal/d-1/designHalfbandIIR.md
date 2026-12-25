# designHalfbandIIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/halfband-iir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/halfband-iir.ts)

**Surfaces:** functions export

**Usage**

```ts
designHalfbandIIR(opts: HalfbandIirOptions): HalfbandIir
```

**See Also:** [`iirlinphase`](../i-2/iirlinphase.md)
<!-- END GENERATED -->

Half-band IIR filter as a sum of two allpasses.

## Details

- `designHalfbandIIR(opts)` designs the half-band IIR whose low and high outputs are power complementary: `|H(f)|² + |H(1 - f)|² = 1` (MATLAB `designHalfbandIIR`).
- `'ellip'` (default) has the steepest transition, `'butter'` the flattest bands, and `'quasilinphase'` makes `A1` a pure delay, so the phase is nearly linear.
- The result is `{ filter, a0, a1 }` for the total filter and its two allpass branches.

## Examples

### Basic Examples

```ts
const h = designHalfbandIIR({ transitionWidth: 0.1, stopbandAttenuation: 80 });
h.filter.filterOrder; // => 13
```

## See Also

[`designHalfbandFIR`](designHalfbandFIR.md) is the FIR form, and [`iirlinphase`](../i-2/iirlinphase.md) fixes the phase design.
