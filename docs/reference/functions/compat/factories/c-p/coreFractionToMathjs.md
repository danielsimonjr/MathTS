# coreFractionToMathjs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/factories/shims.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/factories/shims.ts)

**Surfaces:** package root

**Usage**

```ts
coreFractionToMathjs(v: Fraction): CompatFractionValue
```

**See Also:** [`compatFractionToCoreFraction`](compatFractionToCoreFraction.md) · [`coreFractionToCompatFraction`](coreFractionToCompatFraction.md) · [`isBigNumber_`](isBigNumber_.md) · [`isComplex_`](isComplex_.md) · [`isFraction_`](isFraction_.md) · [`isNumber_`](isNumber_.md) · [`mathjsToCoreFraction`](mathjsToCoreFraction.md)
<!-- END GENERATED -->

Bridge a MathTS core `Fraction` into the bundled mathjs fraction.js class (old name of `coreFractionToCompatFraction`).

## Details

- `coreFractionToMathjs` is the same function object as [`coreFractionToCompatFraction`](coreFractionToCompatFraction.md); the call behaves identically.
- The name exists for code written before the rename to `coreFractionToCompatFraction`; new code uses that name (the deprecation note in `compat/src/factories/shims.ts`).

## Examples

```ts
const {
  coreFractionToMathjs,
  coreFractionToCompatFraction,
  compatFractionToCoreFraction,
  fraction,
} = compat;
coreFractionToMathjs === coreFractionToCompatFraction; // => true
String(coreFractionToMathjs(compatFractionToCoreFraction(fraction(5, 4)))); // => '1.25'
```

## See Also

[`coreFractionToCompatFraction`](coreFractionToCompatFraction.md) is the current name of the bridge, and [`compatFractionToCoreFraction`](compatFractionToCoreFraction.md) is its inverse.
