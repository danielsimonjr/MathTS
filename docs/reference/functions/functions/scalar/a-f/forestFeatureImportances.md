# forestFeatureImportances

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/data-scale/feature-selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/data-scale/feature-selection.ts)

**Surfaces:** functions export

**Usage**

```ts
forestFeatureImportances(columns: readonly Float64Array[], observed: Float64Array, options: FeatureForestOptions = {}): Float64Array
```

**See Also:** [`selectKFeatures`](../p-s/selectKFeatures.md)
<!-- END GENERATED -->

Importance of each feature column by an extra-randomized forest of trees.

## Details

- Grows a random forest of regression trees on the columns against the observed target and returns one importance per feature (a `Float64Array` aligned with `columns`); the values decay to `0` for a constant feature.
- `options` (default `{}`) tunes the forest; `options.seed` makes the forest reproducible. A noise column scores lower than a column that drives the target.
- The function is the same forest that [`selectKFeatures`](../p-s/selectKFeatures.md) ranks with.

## Examples

### Basic Examples

```ts
const cols = [new Float64Array([0, 1, 2, 3]), new Float64Array([9, 9, 9, 9])];
const obs = new Float64Array([4, 8, 12, 16]);
[...forestFeatureImportances(cols, obs)]; // => [1, 0]
```

## See Also

[`selectKFeatures`](../p-s/selectKFeatures.md) keeps the top-`k` indices, and [`denoiseTarget`](denoiseTarget.md).
