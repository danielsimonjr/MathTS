# isFraction_

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/factories/shims.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/factories/shims.ts)

**Surfaces:** package root

**Usage**

```ts
isFraction_(x: unknown): x is Fraction | CompatFractionValue
```

**See Also:** [`compatFractionToCoreFraction`](compatFractionToCoreFraction.md) · [`coreFractionToCompatFraction`](coreFractionToCompatFraction.md) · [`coreFractionToMathjs`](coreFractionToMathjs.md) · [`isBigNumber_`](isBigNumber_.md) · [`isComplex_`](isComplex_.md) · [`isNumber_`](isNumber_.md) · [`mathjsToCoreFraction`](mathjsToCoreFraction.md)
<!-- END GENERATED -->

Return `true` when the value is a core `Fraction` or a compat fraction value.

## Details

- Returns `true` for a core `Fraction` instance and for the compat frac.js values ([`isCompatFractionValue`](../../fraction/i/isCompatFractionValue.md) accepts the latter shape).
- Returns `false` for numbers and every other value.
- The name carries the trailing `_` of the compat shim layer, and its displayed name is `isFraction`, the mathjs parity name.

## Examples

```ts
const { isFraction_, fraction } = compat;
isFraction_(fraction(1, 2)); // => true
isFraction_(2); // => false
```

## See Also

[`isCompatFractionValue`](../../fraction/i/isCompatFractionValue.md) guards the compat fraction shape alone, and [`compatFractionToCoreFraction`](compatFractionToCoreFraction.md) bridges either shape into a core `Fraction`.
