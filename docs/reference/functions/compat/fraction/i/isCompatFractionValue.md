# isCompatFractionValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/fraction/fraction-class.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/fraction/fraction-class.ts)

**Surfaces:** package root

**Usage**

```ts
isCompatFractionValue(value: unknown): value is CompatFractionValue
```

**Aliases:** `isMathjsFraction`
<!-- END GENERATED -->

Return `true` when the value is a compat fraction value.

## Details

- Returns `true` for an instance of the bundled frac.js class and for a plain object whose marker matches: `isFraction === true` with `s`, `n` and `d` holding `bigint` values.
- Returns `false` for a core `Fraction` instance and for numbers, strings and every other value; [`isFraction_`](../../factories/c-p/isFraction_.md) accepts both shapes.
- The alias `isMathjsFraction` is the compat-side spelling of the same check.

## Examples

```ts
const { isCompatFractionValue, fraction } = compat;
isCompatFractionValue(fraction(1, 2)); // => true
isCompatFractionValue(1 / 2); // => false
```

```ts
const { isCompatFractionValue } = compat;
isCompatFractionValue({ isFraction: true, s: 1n, n: 1n, d: 3n }); // => true
```

## See Also

[`isFraction_`](../../factories/c-p/isFraction_.md) accepts both fraction shapes, and [`coreFractionToCompatFraction`](../../factories/c-p/coreFractionToCompatFraction.md) builds the values this guard accepts.
