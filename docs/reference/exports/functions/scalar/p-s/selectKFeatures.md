# selectKFeatures

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/data-scale/feature-selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/data-scale/feature-selection.ts)

**Surfaces:** functions export

**Usage**

```ts
selectKFeatures(columns: readonly Float64Array[], observed: Float64Array, k: number, options: FeatureForestOptions = {}): number[]
```

**See Also:** [`forestFeatureImportances`](../a-f/forestFeatureImportances.md)
<!-- END GENERATED -->

Keeps the indices of the `k` most important feature columns.

## Details

- Ranks the feature columns with [`forestFeatureImportances`](../a-f/forestFeatureImportances.md) and returns the `k` highest-ranked indices in that rank order (a plain `number[]`).
- `options` is passed to the forest unchanged; `options.seed` makes the selection reproducible.
- With `k >= columns.length` every index is returned.

## Examples

### Basic Examples

```ts
const cols = [new Float64Array([1, 2, 3, 4])];
const obs = new Float64Array([2, 4, 6, 8]);
selectKFeatures(cols, obs, 1); // => [0]
```

## See Also

[`forestFeatureImportances`](../a-f/forestFeatureImportances.md) returns the full importance vector, and [`denoiseTarget`](../a-f/denoiseTarget.md).
