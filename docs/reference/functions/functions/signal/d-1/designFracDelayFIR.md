# designFracDelayFIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/multirate-fir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/multirate-fir.ts)

**Surfaces:** functions export

**Usage**

```ts
designFracDelayFIR(delay: number, opts?: FracDelayOptions): FracDelayFilter
```

**See Also:** [`designHalfbandFIR`](designHalfbandFIR.md) · [`designMultirateFIR`](../d-2/designMultirateFIR.md)
<!-- END GENERATED -->

FIR fractional delay filter.

## Details

- `designFracDelayFIR(delay, opts?)` designs the FIR of the sinc of an ideal delay under a Kaiser window that moves with the delay (MATLAB `designFracDelayFIR`).
- The result `{ h, i0, bandwidth }` holds the filter, the offset of its first tap, and the bandwidth where the group delay is within a tolerance.

## Examples

### Basic Examples

```ts
designFracDelayFIR(0.5, { filterLength: 9 }).h.length; // => 9
```

## See Also

[`designMultirateFIR`](../d-2/designMultirateFIR.md) is the upsampling filter of the same family.
