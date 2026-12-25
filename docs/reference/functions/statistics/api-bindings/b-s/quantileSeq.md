# quantileSeq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/bindings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/bindings.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quantileSeq(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
quantileSeq(...args: unknown[]): unknown
```

**See Also:** [`corr`](corr.md) · [`gamma`](gamma.md) · [`kldivergence`](kldivergence.md) · [`mad`](mad.md) · [`median`](median.md) · [`mode`](mode.md) · [`prod`](prod.md)
<!-- END GENERATED -->

Quantiles of a sample at one or more probabilities.

## Details

- `quantileSeq(data, p)` takes a probability or a list of them and returns one value or a list; the mathjs factory carries the interpolated and the sorted-subset conventions of the typed dispatch.

## Examples

### Basic Examples

```ts
quantileSeq([1, 2, 3, 4, 5], [0.25, 0.5]); // => [2, 3]
```

## See Also

[`median`](median.md) is the 0.5 case; [`parallelStatQuantile`](../../parallel-summaries/i-p/parallelStatQuantile.md) is the worker form.
