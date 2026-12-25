# mathjsToCoreFraction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/factories/shims.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/factories/shims.ts)

**Surfaces:** package root

**Usage**

```ts
mathjsToCoreFraction(v: CompatFractionValue): Fraction
```

**See Also:** [`compatFractionToCoreFraction`](compatFractionToCoreFraction.md) · [`coreFractionToCompatFraction`](coreFractionToCompatFraction.md) · [`coreFractionToMathjs`](coreFractionToMathjs.md) · [`isBigNumber_`](isBigNumber_.md) · [`isComplex_`](isComplex_.md) · [`isFraction_`](isFraction_.md) · [`isNumber_`](isNumber_.md)
<!-- END GENERATED -->

Bridge a mathjs fraction.js value into a MathTS core `Fraction` (old name of `compatFractionToCoreFraction`).

## Details

- `mathjsToCoreFraction` is the same function object as [`compatFractionToCoreFraction`](compatFractionToCoreFraction.md); the call behaves identically.
- The name exists for code written before the rename to `compatFractionToCoreFraction`; new code uses that name (the deprecation note in `compat/src/factories/shims.ts`).

## Examples

```ts
const { mathjsToCoreFraction, compatFractionToCoreFraction, fraction } = compat;
mathjsToCoreFraction === compatFractionToCoreFraction; // => true
String(mathjsToCoreFraction(fraction(3, 4))); // => '0.75'
```

## See Also

[`compatFractionToCoreFraction`](compatFractionToCoreFraction.md) is the current name of the bridge, and [`coreFractionToCompatFraction`](coreFractionToCompatFraction.md) is its inverse.
