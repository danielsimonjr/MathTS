# histogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/histogram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/histogram.ts)

**Surfaces:** package root

**Usage**

```ts
histogram(data: unknown, opts?: PlotOptions & { bins?: number; }): string
```

<!-- END GENERATED -->

Histogram of a 1-D sample, drawn as bars at the bin centres.

## Details

- `histogram(data, opts?)` bins the sample with the `histogram` binning call of `@danielsimonjr/mathts-functions` and draws one bar per bin at the bin centres.
- The option `bins` sets the bin count (default 10). It is read by the binning call, not by the plot options.
- The bars use the y-axis label `count` unless the options set `yLabel` themselves.
- Empty input (nothing coercible to a numeric series) renders the shared empty-data chart, which prints `no data`.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
histogram([1, 2, 2, 3], { bins: 3 }).startsWith('<svg'); // => true
```

### Options

```ts
histogram([1, 2, 2, 3], { bins: 3, title: 'sample' }).includes('sample'); // => true
```

## See Also

[`bar`](bar.md) plots bar heights from data you already have rather than from a bin count, and the [`histogram`](../../../statistics/descriptive-measures/d-h/histogram.md) page of `@danielsimonjr/mathts-statistics` covers the binning distribution function.
