# isZeroExact

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isZeroExact(value: unknown, options?: PossibleZeroOptions): boolean
```

**See Also:** [`allMatch`](../a-b/allMatch.md) · [`allTrue`](../a-b/allTrue.md) · [`anyMatch`](../a-b/anyMatch.md) · [`anyTrue`](../a-b/anyTrue.md) · [`combinationTable`](../c-e/combinationTable.md) · [`containsAll`](../c-e/containsAll.md) · [`containsAny`](../c-e/containsAny.md) · [`containsExactly`](../c-e/containsExactly.md)
<!-- END GENERATED -->

Test exact mathematical zero without a floating-point tolerance.

## Details

- `isZeroExact` is an alias for `possibleZeroQ`; it is true only for exact zero by default.
- It supports numbers, bigints, `BigNumber`, `Fraction`, `Complex`, and exact rational expression strings.
- A `tolerance` option enables a tolerance-based test when explicitly requested.

## Examples

### Basic Examples

```ts
isZeroExact(0); // => true
isZeroExact(1e-20); // => false
```

### Scope

```ts
isZeroExact(0n); // => true
isZeroExact(1n); // => false
```

### Properties and Relations

```ts
isZeroExact(1e-20, { tolerance: 1e-12 }); // => true
```

## See Also

[`possibleZeroQ`](../n-r/possibleZeroQ.md), the canonical name of this predicate.
