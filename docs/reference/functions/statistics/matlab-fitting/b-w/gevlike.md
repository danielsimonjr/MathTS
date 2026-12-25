# gevlike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/negative-log-likelihoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/negative-log-likelihoods.ts)

**Surfaces:** functions export

**Usage**

```ts
gevlike(params: ArrayLike<number>, data: ArrayLike<number>, options?: LikelihoodOptions): LikelihoodValue
```

**See Also:** [`betalike`](betalike.md) · [`evlike`](evlike.md) · [`explike`](explike.md) · [`gamlike`](gamlike.md) · [`gplike`](gplike.md) · [`lognlike`](lognlike.md) · [`normlike`](normlike.md) · [`wbllike`](wbllike.md)
<!-- END GENERATED -->

Negative log-likelihood of the generalized extreme value law at `[k, sigma, mu]`.

## Details

- SciPy has the shape `c = -k`. `sigma <= 0` gives NaN and an observation outside the support gives `Infinity`; `censoring` and `frequency` work as in `normlike`.

## Examples

### Basic Examples

```ts
gevlike([0, 1, 0], [0])[0]; // => 1
```

## See Also

{gevfit@matlab-fitting} estimates the parameters; {evlike@matlab-fitting} is the two-parameter form.
