# kernelDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/data-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/data-families.ts)

**Surfaces:** functions export

**Usage**

```ts
kernelDist(data: ArrayLike<number>, options?: KernelDistOptions): KernelDistribution
```

**See Also:** [`empiricalDist`](../e-f/empiricalDist.md) · [`kernelMixtureDist`](kernelMixtureDist.md)
<!-- END GENERATED -->

Kernel distribution with the conventions of MATLAB `KernelDistribution`.

## Details

- Every kernel has variance 1, so the bandwidth is a standard deviation.
- `options.support` may be `'unbounded'` (default), `'positive'` or `[lower, upper]`.

## Examples

### Basic Examples

```ts
kernelDist([0], { bandwidth: 1, kernel: 'box' }).pdf(0); // => 0.2886751345948129
```

## See Also

[`kernelMixtureDist`](../k-l/kernelMixtureDist.md), [`smoothKernelDistribution`](../s/smoothKernelDistribution.md), [`empiricalDist`](../e-f/empiricalDist.md), and [`histogramDist`](../h-j/histogramDist.md).
