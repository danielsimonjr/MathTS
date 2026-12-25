# ServiceExecute

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
ServiceExecute(service: string | { name: string; execute: ServiceHandler; }, request: string, params?: Readonly<Record<string, unknown>>): unknown
```

**See Also:** [`CoordinateBoundingBox`](../a-c/CoordinateBoundingBox.md) · [`CoordinateBounds`](../a-c/CoordinateBounds.md) · [`CountDistinct`](../a-c/CountDistinct.md) · [`CountDistinctBy`](../a-c/CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](../m-o/MaximalBy.md)
<!-- END GENERATED -->

Runs a named request against a built-in or custom service.

## Details

- `ServiceExecute(service, request, params?)` accepts the built-in service `'Statistics'` (`'Summary'` and `'Quantiles'` requests over `params.data`; browser-safe, no network or filesystem I/O) or a custom `{ name, execute }` service descriptor whose callback receives `(request, params)`.
- The built-in `Summary` reply is `{ count, min, max, mean, median }`; a non-empty numeric `data` array is required for it.

## Examples

### Basic Examples

```ts
ServiceExecute('Statistics', 'Summary', { data: [1, 2, 3] });
// => { count: 3, min: 1, max: 3, mean: 2, median: 2 }
```

## See Also

[`SemanticImport`](SemanticImport.md) brings the data a service consumes in.
