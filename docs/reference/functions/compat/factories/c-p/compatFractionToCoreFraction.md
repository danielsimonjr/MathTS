# compatFractionToCoreFraction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/factories/shims.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/factories/shims.ts)

**Surfaces:** package root

**Usage**

```ts
compatFractionToCoreFraction(v: CompatFractionValue): Fraction
```

**See Also:** [`coreFractionToCompatFraction`](coreFractionToCompatFraction.md) · [`coreFractionToMathjs`](coreFractionToMathjs.md) · [`isBigNumber_`](isBigNumber_.md) · [`isComplex_`](isComplex_.md) · [`isFraction_`](isFraction_.md) · [`isNumber_`](isNumber_.md) · [`mathjsToCoreFraction`](mathjsToCoreFraction.md)
<!-- END GENERATED -->

Bridge a mathjs fraction.js value into a MathTS core `Fraction`.

## Details

- Reads the sign `s`, numerator `n` and denominator `d` of the frac.js value, each a `bigint`, and writes the sign into the numerator: `s < 0n` negates `n`.
- Returns a core `Fraction`, whose value is the numerator and denominator pair of `numerator` and `denominator` properties (also `bigint`).
- Accepts the bundled frac.js instances and every value [`isCompatFractionValue`](../../fraction/i/isCompatFractionValue.md) accepts.
- [`coreFractionToCompatFraction`](coreFractionToCompatFraction.md) is the inverse, and the pair round-trips a value.

## Examples

```ts
const { compatFractionToCoreFraction, fraction } = compat;
const f = compatFractionToCoreFraction(fraction(1, 3));
String(f); // => '0.(3)'
f.numerator; // => 1n
```

```ts
compat.compatFractionToCoreFraction(compat.fraction(-2, 5)).numerator; // => -2n
```

## See Also

[`coreFractionToCompatFraction`](coreFractionToCompatFraction.md) is the inverse bridge, and [`isFraction_`](isFraction_.md) accepts both fraction shapes.
