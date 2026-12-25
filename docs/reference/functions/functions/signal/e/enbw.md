# enbw

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/decibels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/decibels.ts)

**Surfaces:** functions export

**Usage**

```ts
enbw(window: SignalInput, fs?: number): number
```

**See Also:** [`db`](../d-1/db.md) · [`db2pow`](../d-1/db2pow.md) · [`peak2rms`](../p-1/peak2rms.md) · [`pow2db`](../p-2/pow2db.md) · [`rssq`](../r-2/rssq.md) · [`vectorstrength`](../u-v/vectorstrength.md)
<!-- END GENERATED -->

Equivalent noise bandwidth of a window.

## Details

- `enbw(window, fs?)` computes `fs · Σ w² / (Σ w)²` in bins, the MATLAB `enbw`; without `fs` the bin width is one sample.
- The window samples must not sum to 0.

## Examples

### Basic Examples

```ts
enbw([1, 1, 1, 1]); // => 1
```

## See Also

[`getWindow`](../g-h/getWindow.md) builds the window, and [`pspectrum`](../p-2/pspectrum.md) applies one.
