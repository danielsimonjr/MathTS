# medianSelect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/selection.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
medianSelect(arrInput: ScientificVector): f64
```

**See Also:** [`maxSelect`](maxSelect.md) · [`minSelect`](minSelect.md) · [`quickSelect`](../q-t/quickSelect.md)
<!-- END GENERATED -->

Median of an array in O(n) average time by quickselect.

## Details

- `medianSelect(arr)` leaves the input unmodified; an empty array or one that holds a NaN gives NaN, because quickselect has no order for NaN (`median` and `numpy.median` also give NaN).

## Examples

### Basic Examples

```ts
medianSelect([3, 1, 4, 1, 5, 9, 2, 6]); // => 3.5
medianSelect([1, 2, 3, 4, 5]); // => 3
```

## See Also

[`quickSelect`](../q-t/quickSelect.md) takes any order statistic; [`median`](../../api-bindings/b-s/median.md) sorts.
