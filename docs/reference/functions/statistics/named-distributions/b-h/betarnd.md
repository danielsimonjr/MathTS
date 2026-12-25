# betarnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
betarnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md) · [`geocdf`](geocdf.md)
<!-- END GENERATED -->

Beta random numbers: `betarnd(a, b, ...size)`.

## Details

- The shapes are `a` and `b`; both must be positive.

## Examples

### Basic Examples

```ts
rng('default');
betarnd(2, 3); // => 0.5241275180712083
```

## See Also

[`betaPDF`](../../api-bindings/b-s/betaPDF.md) is the density; [`betafit`](../../matlab-fitting/b-w/betafit.md) fits the shapes.
