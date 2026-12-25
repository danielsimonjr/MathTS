# unifrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
unifrnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`betarnd`](../b-h/betarnd.md) · [`binornd`](../b-h/binornd.md) · [`chi2inv`](../b-h/chi2inv.md) · [`chi2rnd`](../b-h/chi2rnd.md) · [`evrnd`](../b-h/evrnd.md) · [`exprnd`](../b-h/exprnd.md) · [`frnd`](../b-h/frnd.md) · [`gamrnd`](../b-h/gamrnd.md)
<!-- END GENERATED -->

Uniform random numbers on `(a, b)`: `unifrnd(a, b, ...size)`.

## Details

- The sizes and the stream work as in `rand`.

## Examples

### Basic Examples

```ts
rng('default');
unifrnd(2, 5); // => 4.444171059179537
```

## See Also

[`rand`](../../random-generators/d-r/rand.md) draws on (0, 1); [`lhsdesign`](../../experimental-design/f-q/lhsdesign.md) stratifies the unit cube.
