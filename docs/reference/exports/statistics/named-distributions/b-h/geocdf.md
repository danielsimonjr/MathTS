# geocdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
geocdf(x: NumericArg, ...params: (NumericArg | 'upper')[]) => NumericResult
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md)
<!-- END GENERATED -->

Geometric distribution function of the failures before a success: `geocdf(x, p)`.

## Details

- The first attempt has zero previous failures, so `geocdf(0, p)` equals `p`. The final argument `'upper'` selects the strict upper tail `P(X > x)`.

## Examples

### Basic Examples

```ts
geocdf(0, 0.25); // => 0.24999999999999997
```

### Applications

With independent attempts and a success probability of one half, the chance of still waiting after three attempts is the probability of more than two failures.

```ts
geocdf([0, 1, 2], 0.5, 'upper'); // => [0.5, 0.25, 0.125]
```

## See Also

[`pgeom`](../i-q/pgeom.md) is the Mathcad name; [`geoinv`](geoinv.md) inverts it.
