# corr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/bindings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/bindings.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
corr(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
corr(...args: unknown[]): unknown
```

**See Also:** [`gamma`](gamma.md) · [`kldivergence`](kldivergence.md) · [`mad`](mad.md) · [`median`](median.md) · [`mode`](mode.md) · [`prod`](prod.md) · [`quantileSeq`](quantileSeq.md)
<!-- END GENERATED -->

Pearson correlation of two samples, or the correlation matrix of the columns of one sample.

## Details

- `corr(x, y)` gives the Pearson correlation of two equal-length samples; `corr(M)` gives the correlation matrix of one sample's variables.

## Examples

### Basic Examples

```ts
corr([1, 2, 3], [2, 4, 5]); // => 0.9819805060619659
```

## See Also

[`corrcoef`](../../correlation-measures/a-n/corrcoef.md) gives the full matrix explicitly; [`pearsonr`](../../correlation-measures/p-x/pearsonr.md) adds a test.
