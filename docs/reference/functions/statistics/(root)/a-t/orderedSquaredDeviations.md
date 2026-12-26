# orderedSquaredDeviations

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/ordered-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/ordered-reductions.ts)

**Surfaces:** package root

**Usage**

```ts
orderedSquaredDeviations(values: number[]): number | undefined
```

**See Also:** [`countNumberLeaves`](countNumberLeaves.md) · [`foldNumberLeaves`](foldNumberLeaves.md) · [`productNumberLeaves`](productNumberLeaves.md) · [`sumNumberLeaves`](sumNumberLeaves.md)
<!-- END GENERATED -->

Sums the squared deviations from the mean in input order, or reports where the unscaled two-pass algorithm is not safe.

## Details

- Returns `sum (x[i] − mean)^2` for finite data, walking the values in input order so the result matches the documented two-pass computation of `variance` and `std`.
- Returns `undefined` for an empty input, for a mean that is not finite, for any intermediate square below the smallest normal double (`2.2250738585072014e-308`) that is not exactly zero, or for a total that is not finite — the caller then switches to the scaled algorithm (#1229-style two-pass guards).
- The mean comes from [`sumNumberLeaves`](sumNumberLeaves.md), so nested arrays are flattened by the same leaf walk.

## Examples

### Basic Examples

```ts
orderedSquaredDeviations([1, 2, 3, 4]); // => 5
orderedSquaredDeviations([2, 4, 4, 4, 5, 5, 7, 9]); // => 32
orderedSquaredDeviations([]); // => undefined
```

## See Also

[`sumNumberLeaves`](sumNumberLeaves.md) computes the total the mean needs, and [`flattenForStatistics`](flattenForStatistics.md) prepares a matrix or typed array for the same walk.
