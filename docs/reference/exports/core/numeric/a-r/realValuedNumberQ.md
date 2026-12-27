# realValuedNumberQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/precision.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/precision.ts)

**Surfaces:** functions export

**Usage**

```ts
realValuedNumberQ(x: unknown): boolean
```

**See Also:** [`accuracy`](accuracy.md) · [`chop`](chop.md) · [`digits`](digits.md) · [`inexactNumberQ`](inexactNumberQ.md) · [`numeratorDenominator`](numeratorDenominator.md) · [`precision`](precision.md) · [`realExponent`](realExponent.md) · [`setAccuracy`](../s/setAccuracy.md)
<!-- END GENERATED -->

Test whether a value is an explicit finite real number.

## Details

- `true` for a finite `number`, a `bigint`, a `Fraction`, a finite `BigNumber`, and a `Complex` with finite `re` and an exact zero imaginary part (`im === 0`).
- `false` for a `Complex` with a non-zero imaginary part, `NaN`, `±Infinity`, and every non-numeric value.
- Never throws.

## Examples

### Basic Examples

```ts
realValuedNumberQ(2.5); // => true
realValuedNumberQ(10n); // => true
```

### Scope

```ts
realValuedNumberQ(new Complex(3, 0)); // => true
realValuedNumberQ(new Complex(3, 1)); // => false
```

## See Also

[`inexactNumberQ`](inexactNumberQ.md), [`isFraction`](../../type-guards/i-1/isFraction.md), and [`isBigNumber`](../../factory-substrate/c-r/isBigNumber.md).
