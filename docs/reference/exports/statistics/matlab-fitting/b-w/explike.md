# explike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/negative-log-likelihoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/negative-log-likelihoods.ts)

**Surfaces:** functions export

**Usage**

```ts
explike(mu: number, data: ArrayLike<number>, options?: LikelihoodOptions): [nlogL: number, avar: number]
```

**See Also:** [`betalike`](betalike.md) · [`evlike`](evlike.md) · [`gamlike`](gamlike.md) · [`gevlike`](gevlike.md) · [`gplike`](gplike.md) · [`lognlike`](lognlike.md) · [`normlike`](normlike.md) · [`wbllike`](wbllike.md)
<!-- END GENERATED -->

Negative log-likelihood of the exponential law at its mean `mu`.

## Details

- `mu <= 0` gives NaN and a negative observation gives NaN; `censoring` and `frequency` work as in `normlike`. The second result is a number.

## Examples

### Basic Examples

```ts
explike(2, [1, 2, 3])[0]; // => 5.079441541679836
```

## See Also

[`exponentialFit`](exponentialFit.md) estimates the mean.
