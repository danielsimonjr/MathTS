# coreFractionToCompatFraction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/factories/shims.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/factories/shims.ts)

**Surfaces:** package root

**Usage**

```ts
coreFractionToCompatFraction(v: Fraction): CompatFractionValue
```

**See Also:** [`compatFractionToCoreFraction`](compatFractionToCoreFraction.md) · [`coreFractionToMathjs`](coreFractionToMathjs.md) · [`isBigNumber_`](isBigNumber_.md) · [`isComplex_`](isComplex_.md) · [`isFraction_`](isFraction_.md) · [`isNumber_`](isNumber_.md) · [`mathjsToCoreFraction`](mathjsToCoreFraction.md)
<!-- END GENERATED -->

Bridge a MathTS core `Fraction` into the bundled mathjs fraction.js class.

## Details

- Returns an instance of the bundled frac.js class: the value carries the marker `isFraction: true` and holds `s`, `n` and `d` as `bigint` properties, with the sign in `s`.
- The instance formats like the frac.js value of the same ratio, so `String(bridge(Fraction(1, 3)))` reads `0.(3)`.
- [`compatFractionToCoreFraction`](compatFractionToCoreFraction.md) is the inverse, and the pair round-trips a value.

## Examples

```ts
const { coreFractionToCompatFraction, compatFractionToCoreFraction, fraction } = compat;
const g = coreFractionToCompatFraction(compatFractionToCoreFraction(fraction(1, 3)));
String(g); // => '0.(3)'
g.s; // => 1n
g.d; // => 3n
g.isFraction; // => true
```

```ts
const { coreFractionToCompatFraction, compatFractionToCoreFraction, fraction } = compat;
const g = coreFractionToCompatFraction(compatFractionToCoreFraction(fraction(-2, 5)));
String(g); // => '-0.4'
g.s; // => -1n
```

## See Also

[`compatFractionToCoreFraction`](compatFractionToCoreFraction.md) is the inverse bridge, and [`isFraction_`](isFraction_.md) accepts both fraction shapes.
