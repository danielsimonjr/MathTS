# corr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/bindings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/bindings.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
corr(Array, Array)
corr(Array, Matrix)
corr(Matrix, Array)
corr(Float64Array, Float64Array)
corr(Float32Array, Float32Array)
corr(Matrix, Matrix)
```

**See Also:** [`gamma`](gamma.md) · [`kldivergence`](kldivergence.md) · [`mad`](mad.md) · [`median`](median.md) · [`mode`](mode.md) · [`prod`](prod.md) · [`quantileSeq`](quantileSeq.md)
<!-- END GENERATED -->

Computes a correlation coefficient for two vectors or a correlation matrix for the columns of a data table.

## Details

- `corr(x, y)` gives the Pearson correlation of two equal-length samples. In `corr(M)`, each row is an observation and each column a variable.

## Options

- Set `type` to `'Spearman'` or `'Kendall'` to measure rank association. The default is `'Pearson'`.
- The default `rows: 'all'` keeps every observation. Use `'complete'` to drop any row containing NaN, or `'pairwise'` to drop rows separately for each pair of columns.

## Examples

### Basic Examples

```ts
corr([1, 2, 3], [2, 4, 5]); // => 0.9819805060619659
```

### Scope

As the first column increases, the second decreases linearly.

```ts
corr([
  [1, 4],
  [2, 2],
  [3, 0],
]); // => [[1, -1], [-1, 1]]
```

### Options

Squaring these positive measurements preserves their ranks, so the Spearman correlation is one.

```ts
corr([1, 2, 3], [1, 4, 9], { type: 'Spearman' }); // => 1
```

## See Also

[`corrcoef`](../../correlation-measures/a-n/corrcoef.md) gives the full matrix explicitly; [`pearsonr`](../../correlation-measures/p-x/pearsonr.md) adds a test.
