# exactOrder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/numeric-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/numeric-data.ts)

**Surfaces:** package root

**Usage**

```ts
exactOrder(compare: (a: unknown, b: unknown) => unknown): (a: unknown, b: unknown) => number
```

**See Also:** [`flattenForStatistics`](flattenForStatistics.md) · [`isConstantArrayLike`](isConstantArrayLike.md) · [`typedArrayPairToNumbers`](typedArrayPairToNumbers.md)
<!-- END GENERATED -->

Builds an order-statistics comparator that compares numbers and BigNumbers exactly.

## Details

- Returns a comparator `(a, b) => -1 | 0 | 1`. Numbers compare with `<` and `>`; a BigNumber against a number or another BigNumber compares with its `cmp`, so the exact decimals decide instead of the float conversion; every other type (Fraction, Unit) falls back to the caller's `compare`.
- The fallback matters: `compare` (the typed dispatch) treats values within the config `relTol` as equal, so a selection that uses it gives an order that depends on the input order (#1292). The exact comparison of numbers and BigNumbers removes that dependency where the types allow it.
- The returned comparator sorts numbers and BigNumbers in one list; the sort is stable in the input order only where the caller's `compare` also is.

## Examples

### Basic Examples

```ts
const cmpExact = exactOrder((a, b) => (a < b ? -1 : a > b ? 1 : 0));
cmpExact(new BigNumber('1.0000000000000001'), 1); // => 1
cmpExact(1, new BigNumber('1.0000000000000001')); // => -1
cmpExact(2, 3); // => -1
[10, 0.5, 2].sort(cmpExact); // => [0.5,2,10]
```

## See Also

[`flattenForStatistics`](flattenForStatistics.md) prepares the list such a comparator sorts, and [`typedArrayPairToNumbers`](typedArrayPairToNumbers.md) copies the typed arrays a paired selection reads.
