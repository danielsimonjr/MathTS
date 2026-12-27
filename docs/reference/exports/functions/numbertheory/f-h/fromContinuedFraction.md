# fromContinuedFraction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/rationals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/rationals.ts)

**Surfaces:** functions export

**Usage**

```ts
fromContinuedFraction(terms: readonly ContinuedFractionTerm[]): Fraction
fromContinuedFraction(terms: PeriodicContinuedFraction): number
fromContinuedFraction(terms: readonly ContinuedFractionTerm[] | PeriodicContinuedFraction): Fraction | number
```

**See Also:** [`rat`](../r-t/rat.md) · [`rationalApproximation`](../r-t/rationalApproximation.md) · [`rats`](../r-t/rats.md)
<!-- END GENERATED -->

Reconstruct an exact rational or a quadratic irrational from a continued fraction.

## Details

- For a finite integer list `[a0, a1, ..., an]`, `fromContinuedFraction` returns the exact `Fraction` `a0 + 1/(a1 + 1/(...))` using bigint arithmetic.
- A trailing array denotes a repeating block, as in `[1, [2]]` for `sqrt(2)`; the periodic tail is solved from its quadratic fixed-point equation and returns a number.
- Empty lists, empty periods, and non-positive periodic terms throw `RangeError`.

## Examples

### Basic Examples

```ts
fromContinuedFraction([3, 7, 15, 1]).toString(); // => "3.(1415929203539823008849557522123893805309734513274336283185840707964601769911504424778761061946902654867256637168)"
fromContinuedFraction([1, [2]]); // => 1.4142135623730951
```

### Scope

```ts
fromContinuedFraction([[1]]); // => 1.618033988749895
fromContinuedFraction([2, [1, 1, 1, 4]]); // => 2.6457513110645907
```

## See Also

[`continuedFraction`](../c-e/continuedFraction.md) for the inverse expansion and [`rationalApproximation`](../r-t/rationalApproximation.md) for rational approximations.
