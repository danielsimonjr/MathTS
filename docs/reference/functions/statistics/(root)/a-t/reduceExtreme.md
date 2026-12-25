# reduceExtreme

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/extreme.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/extreme.ts)

**Surfaces:** package root

**Usage**

```ts
reduceExtreme(array: unknown[] | MatrixType, compare: (value: unknown, best: unknown) => unknown, fnName: 'max' | 'min', deps: ReduceExtremeDeps): unknown
```

<!-- END GENERATED -->

Recursively reduces an array or matrix to a single extreme value — the shared walk of `max` and `min`.

## Details

- `compare` is the typed `larger` (for `max`) or `smaller` (for `min`) the calling factory closes over, called as `compare(value, best)`.
- A plain `Array` of numbers takes the fast path: the leading numbers walk with a cached `number` `isNaN` and the cached `number, number` comparison, and the first other element hands the running result to the generic `deepForEach` walk, so no comparison runs twice.
- A NaN wins immediately: the result stays NaN, so no later value is compared with it (a comparison of NaN with a Fraction would convert NaN to a Fraction and throw).
- A string result converts through `numeric(value, safeNumberType(value, config))`. An empty input throws `Cannot calculate max of an empty array` (or `min` for the `min` walk). Errors re-throw as `max: <message>` / `min: <message>` with the value that failed.
- `deps` carries the typed `isNaN` and `numeric`, the config, and — on the fast path — the cached `nan` and `cmp` implementations.

## Examples

### Basic Examples

```ts
reduceExtreme([1, 9, 3], (a, b) => (a > b ? 1 : -1), 'max', {
  config: {},
  nan: (v) => v !== v,
  cmp: (v, best) => v > best,
}); // => 9
reduceExtreme([1, 9, 3], (a, b) => (a < b ? 1 : -1), 'min', {
  config: {},
  nan: (v) => v !== v,
  cmp: (v, best) => v < best,
}); // => 1
reduceExtreme([1, NaN, 3], (a, b) => (a > b ? 1 : -1), 'max', {
  config: {},
  nan: (v) => v !== v,
  cmp: (v, best) => v > best,
}); // => NaN
```

## See Also

[`flattenForStatistics`](flattenForStatistics.md) flattens a matrix input before a reduction, and [`partitionSelectInPlace`](partitionSelectInPlace.md) selects a whole order statistic instead of one extreme.
