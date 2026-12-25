# crosstab

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/contingency-tables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/contingency-tables.ts)

**Surfaces:** functions export

**Usage**

```ts
crosstab<TR extends number | string, TC extends number | string>(x: readonly TR[] | Float64Array, y: readonly TC[] | Float64Array): TwoWayCrosstabResult<TR, TC>
crosstab(sequences: readonly (readonly CrosstabValue[])[], opts?: CrosstabOptions): CrosstabResult
```

**See Also:** [`contingencyAssociation`](contingencyAssociation.md) · [`contingencyMargins`](contingencyMargins.md) · [`expectedFreq`](expectedFreq.md) · [`oddsRatio`](../f-q/oddsRatio.md) · [`relativeRisk`](../r-w/relativeRisk.md)
<!-- END GENERATED -->

Frequency cross-tabulation of one or more label sequences.

## Details

- `crosstab(x, y)` is the two-way form: it returns `{ table, labels, chi2, pValue }` — the count matrix over the observed level pairs, the sorted levels per axis, and the chi-squared independence test of the table.
- `crosstab([seq1, seq2, ...], opts?)` is the N-way form (`scipy.stats.contingency.crosstab`): it returns `{ elements, count }` with the distinct ordered levels per sequence and the multi-dimensional count table; `opts.levels` supplies per-axis candidate levels (its length must match the sequences).
- The two forms are told apart by whether the second argument is a sequence (two-way) or an options object (N-way).

## Examples

### Basic Examples

```ts
crosstab(['a', 'a', 'b'], ['x', 'y', 'y']);
// => { table: [[1, 1], [0, 1]], chi2: 0.75, pValue: 0.38647623077123217, labels: [['a', 'b'], ['x', 'y']] }
crosstab([
  ['a', 'a', 'b'],
  ['x', 'y', 'y'],
]);
// => { elements: [['a', 'b'], ['x', 'y']], count: [[1, 1], [0, 1]] }
```

## See Also

[`expectedFreq`](expectedFreq.md) and [`contingencyAssociation`](contingencyAssociation.md) read the observed table.
