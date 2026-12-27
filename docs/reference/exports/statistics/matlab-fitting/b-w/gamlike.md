# gamlike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/negative-log-likelihoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/negative-log-likelihoods.ts)

**Surfaces:** functions export

**Usage**

```ts
gamlike(params: ArrayLike<number>, data: ArrayLike<number>, options?: LikelihoodOptions): LikelihoodValue
```

**See Also:** [`betalike`](betalike.md) · [`evlike`](evlike.md) · [`explike`](explike.md) · [`gevlike`](gevlike.md) · [`gplike`](gplike.md) · [`lognlike`](lognlike.md) · [`normlike`](normlike.md) · [`wbllike`](wbllike.md)
<!-- END GENERATED -->

Negative log-likelihood of the gamma law at `[a, b]` with the scale `b`.

## Details

- A non-positive parameter or a non-positive observation gives NaN; `censoring` and `frequency` work as in `normlike`.

## Examples

### Basic Examples

```ts
gamlike([1, 2], [1, 2, 3])[0]; // => 5.0794415416798335
```

## See Also

[`gamfit`](gamfit.md) estimates the parameters; [`gammaPDF`](../../api-bindings/b-s/gammaPDF.md) is the rate form.
