# isNumber_

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/factories/shims.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/factories/shims.ts)

**Surfaces:** package root

**Usage**

```ts
isNumber_(x: unknown): x is number
```

**See Also:** [`compatFractionToCoreFraction`](compatFractionToCoreFraction.md) · [`coreFractionToCompatFraction`](coreFractionToCompatFraction.md) · [`coreFractionToMathjs`](coreFractionToMathjs.md) · [`isBigNumber_`](isBigNumber_.md) · [`isComplex_`](isComplex_.md) · [`isFraction_`](isFraction_.md) · [`mathjsToCoreFraction`](mathjsToCoreFraction.md)
<!-- END GENERATED -->

Return `true` when the value is a number (mathjs parity name).

## Details

- Returns `true` for a `number`, including `NaN`; returns `false` for the string `'5'` and every other type.
- The guard is the core `isNumber` check, and the name carries the trailing `_` of the compat shim layer, with the displayed name `isNumber`.

## Examples

```ts
const { isNumber_ } = compat;
isNumber_(5); // => true
isNumber_(NaN); // => true
isNumber_('5'); // => false
```

## See Also

[`isBigNumber_`](isBigNumber_.md), [`isComplex_`](isComplex_.md) and [`isFraction_`](isFraction_.md) are the other guards of the shim layer, and [`isNumber`](../../../functions/shared/i/isNumber.md) is the core-side guard for plain numbers.
