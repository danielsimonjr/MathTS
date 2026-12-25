# designMultirateFIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/multirate-fir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/multirate-fir.ts)

**Surfaces:** functions export

**Usage**

```ts
designMultirateFIR(l: number, m = 1, opts?: MultirateFirOptions): number[]
```

**See Also:** [`designFracDelayFIR`](../d-1/designFracDelayFIR.md) · [`designHalfbandFIR`](../d-1/designHalfbandFIR.md)
<!-- END GENERATED -->

Nyquist FIR filter for a rate change.

## Details

- `designMultirateFIR(l, m?, opts?)` designs the lowpass sinc under a Kaiser window with the cutoff `min(1/l, 1/m)` and the gain `l`, for a rate change by `l / m` (MATLAB `designMultirateFIR`).
- With `m = 1` the filter keeps the input samples of an interpolator; `upfirdn` applies it.

## Examples

### Basic Examples

```ts
designMultirateFIR(3, 1).length; // => 73
```

## See Also

[`upfirdn`](../u-v/upfirdn.md) filters at the new rate.
