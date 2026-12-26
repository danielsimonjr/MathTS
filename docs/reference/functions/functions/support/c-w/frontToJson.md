# frontToJson

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/front-export.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/front-export.ts)

**Surfaces:** functions export

**Usage**

```ts
frontToJson(scored: readonly ScoredCandidate<ScalarNode>[], options?: FrontJsonOptions): FrontJson
```

**See Also:** [`frontToLatexTable`](frontToLatexTable.md)
<!-- END GENERATED -->

Stable JSON report for a scored Pareto front.

## Details

- Each row holds `{ complexity, loss, score, key, tex }`; `key` is `scalarCanonicalKey(item)` and `tex` is `scalarToTex(item)`.
- A non-finite `loss` or `score` is written as a string so the report survives a `JSON` round-trip.

## Examples

### Basic Examples

```ts
frontToJson([{ complexity: 1, loss: 0.5, score: 0, item: scalar.symbol('x') }]).rows[0].key; // => '{"k":"s","v":"x"}'
```

## See Also

[`frontToLatexTable`](frontToLatexTable.md), `scalar`, and [`reviver`](reviver.md).
