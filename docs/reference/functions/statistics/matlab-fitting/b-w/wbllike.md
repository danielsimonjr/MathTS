# wbllike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/negative-log-likelihoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/negative-log-likelihoods.ts)

**Surfaces:** functions export

**Usage**

```ts
wbllike(params: ArrayLike<number>, data: ArrayLike<number>, options?: LikelihoodOptions): LikelihoodValue
```

**See Also:** [`betalike`](betalike.md) · [`evlike`](evlike.md) · [`explike`](explike.md) · [`gamlike`](gamlike.md) · [`gevlike`](gevlike.md) · [`gplike`](gplike.md) · [`lognlike`](lognlike.md) · [`normlike`](normlike.md)
<!-- END GENERATED -->

Negative log-likelihood of the Weibull law at `[a, b]` with the scale `a`.

## Details

- A non-positive parameter or a non-positive observation gives NaN; `censoring` and `frequency` work as in `normlike`.

## Examples

### Basic Examples

```ts
wbllike([2, 1], [1, 2, 3])[0]; // => 5.079441541679836
```

## See Also

[`wblfit`](wblfit.md) estimates the parameters; [`fitacclife`](../../survival-analysis/a-s/fitacclife.md) adds a stress model.
