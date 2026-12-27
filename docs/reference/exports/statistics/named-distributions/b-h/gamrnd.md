# gamrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
gamrnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`geocdf`](geocdf.md)
<!-- END GENERATED -->

Gamma random numbers with shape `a` and scale `b`: `gamrnd(a, b, ...size)`.

## Details

- Both parameters must be positive. Shape `a` and scale `b` give mean `a * b` and variance `a * b²`. For a model specified by rate, set `b` to its reciprocal.

## Examples

### Basic Examples

```ts
rng('default');
gamrnd(2, 3); // => 7.352666973049332
```

## See Also

[`gamfit`](../../matlab-fitting/b-w/gamfit.md) fits the parameters; [`gammaPDF`](../../api-bindings/b-s/gammaPDF.md) uses the rate.
