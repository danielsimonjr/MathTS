# Convergents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/convergents.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/convergents.ts)

**Surfaces:** functions export

**Usage**

```ts
Convergents(input: readonly number[] | number, maxTerms = 10): Fraction[]
```

<!-- END GENERATED -->

The cumulative convergents of a continued fraction.

## Details

- `Convergents(input, maxTerms?)` returns the convergents `p_k/q_k` as exact Fractions, from the partial-quotient list `[a0, a1, ...]` or from a finite real number (expanded with up to `maxTerms` partial quotients, default 10).
- The recurrence runs on BigInts, so the values never lose precision.

## Examples

### Basic Examples

```ts
Convergents([3, 7, 15, 1]).map((f) => [f.numerator, f.denominator]); // => [[3n, 1n], [22n, 7n], [333n, 106n], [355n, 113n]]
```

## See Also

[`ContinuedFractionK`](ContinuedFractionK.md), [`confrac`](../c-2/confrac.md), [`continuedFraction`](../../numbertheory/c-e/continuedFraction.md).
