# betalike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/negative-log-likelihoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/negative-log-likelihoods.ts)

**Surfaces:** functions export

**Usage**

```ts
betalike(params: ArrayLike<number>, data: ArrayLike<number>, options?: Pick<LikelihoodOptions, 'frequency'>): LikelihoodValue
```

**See Also:** [`evlike`](evlike.md) · [`explike`](explike.md) · [`gamlike`](gamlike.md) · [`gevlike`](gevlike.md) · [`gplike`](gplike.md) · [`lognlike`](lognlike.md) · [`normlike`](normlike.md) · [`wbllike`](wbllike.md)
<!-- END GENERATED -->

Negative log-likelihood of the beta law at `[a, b]`.

## Details

- As in MATLAB, the second result is the inverse of the sum of the outer products of the scores, not of the observed information (`mlecov` gives the latter); an observation outside [0, 1] gives NaN, and the entries 0 and 1 count as observations below `sqrt(realmin)` and above `1 - eps / 2`.

## Examples

### Basic Examples

```ts
betalike([2, 1], [0.25, 0.5])[0]; // => 0.6931471805599418
```

## See Also

[`betafit`](betafit.md) estimates the parameters; [`betaPDF`](../../api-bindings/b-s/betaPDF.md) is the density.
