# designHalfbandFIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/multirate-fir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/multirate-fir.ts)

**Surfaces:** functions export

**Usage**

```ts
designHalfbandFIR(opts?: HalfbandFirOptions): number[]
```

**See Also:** [`designFracDelayFIR`](designFracDelayFIR.md) · [`designMultirateFIR`](../d-2/designMultirateFIR.md)
<!-- END GENERATED -->

Half-band FIR filter.

## Details

- `designHalfbandFIR(opts?)` designs the equiripple half-band FIR: two of `filterOrder`, `transitionWidth` and `stopbandAttenuation` determine the filter; the default is the smallest order for a transition of 0.1 and an attenuation of 80 dB (MATLAB `designHalfbandFIR`).
- Every other tap of the result is 0, which is what makes the polyphase half the work.

## Examples

### Basic Examples

```ts
designHalfbandFIR().length; // => 95
```

## See Also

[`designHalfbandIIR`](designHalfbandIIR.md) is the allpass-sum IIR form.
