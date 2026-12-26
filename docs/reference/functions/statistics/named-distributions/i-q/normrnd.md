# normrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
normrnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`betarnd`](../b-h/betarnd.md) · [`binornd`](../b-h/binornd.md) · [`chi2inv`](../b-h/chi2inv.md) · [`chi2rnd`](../b-h/chi2rnd.md) · [`evrnd`](../b-h/evrnd.md) · [`exprnd`](../b-h/exprnd.md) · [`frnd`](../b-h/frnd.md) · [`gamrnd`](../b-h/gamrnd.md)
<!-- END GENERATED -->

Normal random numbers `normrnd(mu, sigma, ...size)`.

## Details

- The second parameter is a standard deviation. Setting `sigma = 0` gives the constant `mu`. Pass two trailing dimensions for a matrix of draws from the MATLAB stream.

## Examples

### Basic Examples

```ts
rng('default');
normrnd(0, 1); // => 1.4985455959640672
normrnd([0, 100], 1, { seed: 1 }); // => [0.8705532693399859, 100.88047909878149]
```

## See Also

[`randn`](../../random-generators/d-r/randn.md) draws standard normals; [`lognrnd`](lognrnd.md) is the lognormal form.
