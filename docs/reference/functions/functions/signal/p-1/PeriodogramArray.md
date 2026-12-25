# PeriodogramArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/welch-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/welch-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
PeriodogramArray(list: unknown, n?: number, d?: number, window?: PartitionWindow): number[]
```

**See Also:** [`cpsd`](../c-2/cpsd.md) · [`pwelch`](../p-2/pwelch.md) · [`tfestimate`](../t/tfestimate.md) · [`welch`](../w-y/welch.md)
<!-- END GENERATED -->

Periodogram array of the Wolfram Language.

## Details

- `PeriodogramArray(list, n?, d?, window?)` computes the squared magnitude of the unitary DFT of the data, with no window and no one-sided folding; entry `k` belongs to the frequency `k / n` cycles per sample.
- With a partition length `n` and step `d` the result is the mean over the partitions; `window` weights each partition.

## Examples

### Basic Examples

```ts
PeriodogramArray([1, 2, 3, 4]); // => [25, 2, 1, 2]
```

## See Also

[`pwelch`](../p-2/pwelch.md) is the segmented, one-sided estimate.
