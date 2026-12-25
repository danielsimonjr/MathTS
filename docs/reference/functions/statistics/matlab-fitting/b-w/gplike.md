# gplike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/negative-log-likelihoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/negative-log-likelihoods.ts)

**Surfaces:** functions export

**Usage**

```ts
gplike(params: ArrayLike<number>, data: ArrayLike<number>, options?: LikelihoodOptions): LikelihoodValue
```

**See Also:** [`betalike`](betalike.md) · [`evlike`](evlike.md) · [`explike`](explike.md) · [`gamlike`](gamlike.md) · [`gevlike`](gevlike.md) · [`lognlike`](lognlike.md) · [`normlike`](normlike.md) · [`wbllike`](wbllike.md)
<!-- END GENERATED -->

Negative log-likelihood of the generalized Pareto law at `[k, sigma]` with the threshold 0.

## Details

- `sigma <= 0` gives NaN and an observation outside the support gives `Infinity`; `censoring` and `frequency` work as in `normlike`.

## Examples

### Basic Examples

```ts
gplike([0, 2], [1, 2, 3])[0]; // => 5.079441541679836
```

## See Also

{gpfit@matlab-fitting} estimates the parameters.
