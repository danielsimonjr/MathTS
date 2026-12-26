# possibleZeroQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
possibleZeroQ(value: unknown, options?: PossibleZeroOptions): boolean
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](../c-e/combinationTable.md) · [`containsAll`](../c-e/containsAll.md) · [`containsAny`](../c-e/containsAny.md) · [`containsExactly`](../c-e/containsExactly.md)
<!-- END GENERATED -->

Test exact zero, with an optional explicit tolerance.

## Details

- `possibleZeroQ(value)` is true only for mathematical zero by default, unlike the tolerance-based `isZero(1e-20)`.
- It supports numbers, bigints, `BigNumber`, `Fraction`, `Complex`, and exact rational arithmetic strings.
- `{ tolerance }` makes the test `|value| <= tolerance`; a negative or non-finite tolerance throws.

## Examples

### Basic Examples

```ts
possibleZeroQ(0); // => true
possibleZeroQ(1e-20); // => false
```

### Scope

```ts
possibleZeroQ(1e-20, { tolerance: 1e-12 }); // => true
possibleZeroQ('1/2 + 1/3 - 5/6'); // => true
```

### Properties and Relations

```ts
possibleZeroQ(new Fraction(0, 5)); // => true
possibleZeroQ(new Fraction(1, 1000000)); // => false
```

## See Also

[`isZeroExact`](../h-m/isZeroExact.md), an alias of this predicate.
