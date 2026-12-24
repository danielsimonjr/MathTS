# kernelMixtureDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/data-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/data-families.ts)

**Surfaces:** functions export

**Usage**

```ts
kernelMixtureDist(data: ArrayLike<number>, options?: KernelMixtureOptions): Distribution
```

**See Also:** [`empiricalDist`](../e-f/empiricalDist.md) · [`kernelDist`](kernelDist.md)
<!-- END GENERATED -->

Kernel mixture distribution: the exact mixture of one kernel per observation.

## Details

- `data` is finite and non-empty; `options.kernel` (default `'gaussian'`), `bandwidth` and `weights` are optional.
- The variance is `Var(data) + h^2 Var(kernel)`.

## Examples

### Basic Examples

```ts
kernelMixtureDist([0], { bandwidth: 1 }).pdf(0); // => 0.3989422804014327
kernelMixtureDist([0], { bandwidth: 1 }).mean; // => 0
```

## See Also

[`kernelDist`](../k-l/kernelDist.md), [`smoothKernelDistribution`](../s/smoothKernelDistribution.md), [`empiricalDist`](../e-f/empiricalDist.md), and [`mixtureDist`](../m/mixtureDist.md).
