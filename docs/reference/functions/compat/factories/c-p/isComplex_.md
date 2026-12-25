# isComplex_

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/factories/shims.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/factories/shims.ts)

**Surfaces:** package root

**Usage**

```ts
isComplex_(x: unknown) => x is Complex
```

**Aliases:** `isComplex`

**See Also:** [`compatFractionToCoreFraction`](compatFractionToCoreFraction.md) · [`coreFractionToCompatFraction`](coreFractionToCompatFraction.md) · [`coreFractionToMathjs`](coreFractionToMathjs.md) · [`isBigNumber_`](isBigNumber_.md) · [`isFraction_`](isFraction_.md) · [`isNumber_`](isNumber_.md) · [`mathjsToCoreFraction`](mathjsToCoreFraction.md)
<!-- END GENERATED -->

Return `true` when the value's prototype carries the Complex marker.

## Details

- Returns `true` for a core `Complex` instance and for the compat `complex()` values; the check reads the prototype marker, as mathjs's `isComplex` does.
- Returns `false` for numbers and every other value, and for the Complex base prototype itself, which the guard names out.
- The name carries the trailing `_` of the compat shim layer, and its displayed name is `isComplex`.

## Examples

```ts
const { isComplex_, complex } = compat;
isComplex_(complex(2, 3)); // => true
isComplex_(2); // => false
```

## See Also

[`isNumber_`](isNumber_.md), [`isFraction_`](isFraction_.md) and [`isBigNumber_`](isBigNumber_.md) are the other guards of the shim layer, and [`complex`](../../../functions/factories/a-c/complex.md) builds the values the guard accepts.
