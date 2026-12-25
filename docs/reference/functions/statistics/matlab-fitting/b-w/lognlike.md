# lognlike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/negative-log-likelihoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/negative-log-likelihoods.ts)

**Surfaces:** functions export

**Usage**

```ts
lognlike(params: ArrayLike<number>, data: ArrayLike<number>, options?: LikelihoodOptions): LikelihoodValue
```

**See Also:** [`betalike`](betalike.md) · [`evlike`](evlike.md) · [`explike`](explike.md) · [`gamlike`](gamlike.md) · [`gevlike`](gevlike.md) · [`gplike`](gplike.md) · [`normlike`](normlike.md) · [`wbllike`](wbllike.md)
<!-- END GENERATED -->

Negative log-likelihood of the lognormal law at `[mu, sigma]` of the logarithms.

## Details

- `sigma <= 0` gives NaN and a non-positive observation gives NaN; `censoring` and `frequency` work as in `normlike`.

## Examples

### Basic Examples

```ts
lognlike([0, 1], [1])[0]; // => 0.9189385332046727
```

## See Also

{lognfit@matlab-fitting} estimates the parameters.
