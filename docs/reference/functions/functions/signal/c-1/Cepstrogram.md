# Cepstrogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/cepstrogram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/cepstrogram.ts)

**Surfaces:** functions export

**Usage**

```ts
Cepstrogram(data: unknown, options: CepstrogramPlotOptions = {}): CepstrogramResult
```

<!-- END GENERATED -->

Short-time cepstrogram.

## Details

- `Cepstrogram(data, n?, d?, window?, opts?)` partitions the data into overlapping frames of `n` stepped by `d` and evaluates the cepstrum of each, with the times and quefrencies of the grid (Wolfram `Cepstrogram`).
- The result is `{ values, times, quefrencies }`.

## Examples

### Basic Examples

```ts
const c = Cepstrogram([0, 1, 0, -1], { samplingFrequency: 8 });
c.quefrencies.length; // => 3
```

## See Also

[`cepstrogramArray`](../c-1/cepstrogramArray.md) is the array-only form.
