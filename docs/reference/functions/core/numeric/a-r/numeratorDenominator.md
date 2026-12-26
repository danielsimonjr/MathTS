# numeratorDenominator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/precision.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/precision.ts)

**Surfaces:** functions export

**Usage**

```ts
numeratorDenominator(x: RationalInput): [bigint, bigint]
```

**See Also:** [`accuracy`](accuracy.md) · [`chop`](chop.md) · [`digits`](digits.md) · [`inexactNumberQ`](inexactNumberQ.md) · [`precision`](precision.md) · [`realExponent`](realExponent.md) · [`realValuedNumberQ`](realValuedNumberQ.md) · [`setAccuracy`](../s/setAccuracy.md)
<!-- END GENERATED -->

Decompose a rational or finite numeric value into its reduced `[numerator, denominator]` pair of `bigint`s.

## Details

- A `Fraction` returns its exact `[numerator, denominator]`; a `bigint` returns `[x, 1n]`.
- A finite `number` returns `BigInt(x)` over `1n` when it is an integer, and otherwise the exact IEEE-754 binary64 dyadic rational. This matches Python `float.as_integer_ratio()`.
- A `BigNumber` returns the exact decimal rational of its value in lowest terms.
- The denominator is always strictly positive. `NaN` or `±Infinity` throws `RangeError`; an unsupported type throws `TypeError`.

## Examples

### Basic Examples

```ts
numeratorDenominator(0.1); // => [3602879701896397n, 36028797018963968n]
numeratorDenominator(3n); // => [3n, 1n]
```

### Scope

```ts
numeratorDenominator(new Fraction(3n, 4n)); // => [3n, 4n]
numeratorDenominator(setPrecision(0.75, 4)); // => [3n, 4n]
```

## See Also

[`realExponent`](realExponent.md), [`setPrecision`](../s/setPrecision.md), and [`numeratorDenominator`](numeratorDenominator.md) of `Fraction` values.
