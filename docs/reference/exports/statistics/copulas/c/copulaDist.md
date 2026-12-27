# copulaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/copulas/copula-distribution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/copulas/copula-distribution.ts)

**Surfaces:** functions export

**Usage**

```ts
copulaDist(kernel: CopulaKernelSpec, marginals: readonly Distribution[]): CopulaDistribution
```

<!-- END GENERATED -->

Joint distribution of marginal laws tied by a copula kernel.

## Details

- `copulaDist(kernel, marginals)` builds `P(X <= x) = C(F_1(x_1), ..., F_d(x_d))`; the kernel follows the `CopulaKernelSpec` form (for example `['Clayton', 1]`), and the marginals must be all continuous or all on the integers (at most 12 of them).
- The 'Maximal' and 'Minimal' kernels have no density with continuous marginals: `pdf` and `logpdf` throw.

## Examples

### Basic Examples

```ts
const d = copulaDist(['Clayton', 1], [uniformDist(0, 1), uniformDist(0, 1)]);
d.cdf([0.5, 0.5]); // => 0.33333333333333337
```

## See Also

[`copulacdf`](copulacdf.md) evaluates the kernel alone.
