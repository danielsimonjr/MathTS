# isBigNumber_

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/factories/shims.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/factories/shims.ts)

**Surfaces:** package root

**Usage**

```ts
isBigNumber_(x: unknown): x is BigNumber
```

**See Also:** [`compatFractionToCoreFraction`](compatFractionToCoreFraction.md) · [`coreFractionToCompatFraction`](coreFractionToCompatFraction.md) · [`coreFractionToMathjs`](coreFractionToMathjs.md) · [`isComplex_`](isComplex_.md) · [`isFraction_`](isFraction_.md) · [`isNumber_`](isNumber_.md) · [`mathjsToCoreFraction`](mathjsToCoreFraction.md)
<!-- END GENERATED -->

Return `true` when the value is a BigNumber (mathjs parity name).

## Details

- Returns `true` for a MathTS core `BigNumber` instance and for a decimal.js instance (the check follows the `isDecimal` marker of the value's constructor, as mathjs's `isBigNumber` does).
- Returns `false` for numbers, strings and every other value; `isNumber_` is the numeric guard of this set.
- The name carries the trailing `_` of the compat shim layer, and its displayed name is `isBigNumber`, the mathjs parity name.

## Examples

```ts
const { isBigNumber_, bignumber } = compat;
isBigNumber_(bignumber(5)); // => true
isBigNumber_(5); // => false
```

## See Also

[`isNumber_`](isNumber_.md), [`isComplex_`](isComplex_.md) and [`isFraction_`](isFraction_.md) are the other guards of the shim layer, and [`bignumber`](../../../functions/factories/a-c/bignumber.md) builds the values the guard accepts.
