# dataDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/sample-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/sample-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
dataDist<K extends keyof DataDistOptions>(representation: K, data: ArrayLike<number>, options?: DataDistOptions[K]): DataDistribution
```

**See Also:** [`categoricalDist`](categoricalDist.md) · [`histogramDist`](../h-j/histogramDist.md) · [`jointCategoricalDist`](../h-j/jointCategoricalDist.md)
<!-- END GENERATED -->

Distribution that represents a sample, in one of four representations.

## Details

- The representation is `'empirical'`, `'histogram'`, `'smoothKernel'` or `'kernelMixture'`.
- `data` is finite and non-empty; the options belong to that representation's constructor.

## Examples

### Basic Examples

```ts
dataDist('empirical', [1, 2, 2, 4]).cdf(2); // => 0.75
dataDist('empirical', [1, 2, 2, 4]).mean; // => 2.25
```

## See Also

[`empiricalDist`](../e-f/empiricalDist.md), [`histogramDist`](../h-j/histogramDist.md), [`smoothKernelDistribution`](../s/smoothKernelDistribution.md), and [`kernelMixtureDist`](../k-l/kernelMixtureDist.md).
