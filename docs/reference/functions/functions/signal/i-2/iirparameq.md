# iirparameq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/parametric-equalizer.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/parametric-equalizer.ts)

**Surfaces:** functions export

**Usage**

```ts
iirparameq(n: number, g: number, w0: number, bw: number, opts?: ParametricEqOptions): DigitalFilter
```

<!-- END GENERATED -->

Parametric equalizer.

## Details

- `iirparameq(n, g, w0, bw, opts?)` designs the order-`n` peak or cut of `g` about the normalized frequency `w0` with the bandwidth `bw`, with a gain that is flat about the center like a Butterworth filter (Orfanidis 2005, MATLAB `iirparameq`).
- With `w0 = 0` or `w0 = 1` the filter is a shelving filter of order `n / 2`, and `bw` is the corner frequency counted from that end.

## Examples

### Basic Examples

```ts
iirparameq(4, 2, 0.25, 0.1).filterOrder; // => 4
```

## See Also

[`designNotchPeakIIR`](../d-2/designNotchPeakIIR.md) has no gain control.
