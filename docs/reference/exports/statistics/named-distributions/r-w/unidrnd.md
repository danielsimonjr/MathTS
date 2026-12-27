# unidrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
unidrnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`lognrnd`](../i-q/lognrnd.md) · [`nbinrnd`](../i-q/nbinrnd.md) · [`ncfinv`](../i-q/ncfinv.md) · [`ncfpdf`](../i-q/ncfpdf.md) · [`ncfrnd`](../i-q/ncfrnd.md) · [`ncfstat`](../i-q/ncfstat.md) · [`nctinv`](../i-q/nctinv.md) · [`nctpdf`](../i-q/nctpdf.md)
<!-- END GENERATED -->

Random integers of `1 ... N` with equal probability: `unidrnd(N, ...size)`.

## Details

- The positive integer `N` is included in the range. Subtract one from each draw for a zero-based index into an array of length `N`. A single size argument requests a square matrix.

## Examples

### Basic Examples

```ts
rng('default');
unidrnd(10); // => 9
```

### Scope

Generate a two-by-two matrix of labels from 1 through 3.

```ts
unidrnd(3, 2, { seed: 1 }); // => [[2, 1], [3, 1]]
```

## See Also

[`randi`](../../random-generators/d-r/randi.md) carries the general bounds.
