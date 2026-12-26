# Counts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
Counts<T>(list: Iterable<T>): Map<T, number>
```

**See Also:** [`AugmentedSymmetricPolynomial`](AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](BiweightLocation.md) · [`BiweightMidvariance`](BiweightMidvariance.md) · [`Cumulant`](Cumulant.md) · [`MinMax`](../m-o/MinMax.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bayes_mvs`](bayes_mvs.md) · [`bounds`](bounds.md)
<!-- END GENERATED -->

Counts the occurrences of each distinct element of a list (`Counts` parity).

## Details

- Returns a `Map` whose insertion order is the first-seen order of the elements.
- The input must be iterable; anything else throws.

## Examples

### Basic Examples

```ts
const m = Counts(['a', 'b', 'a']);
m.get('a'); // => 2
m.get('b'); // => 1
[...m.keys()]; // => ['a', 'b']
```

## See Also

[`tabulate`](../t-v/tabulate.md) returns sorted `{ value, count, percent }` rows.
