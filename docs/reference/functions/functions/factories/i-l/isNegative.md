# isNegative

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isNegative(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
isNegative(...args: unknown[]): unknown
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](../d-h/erf.md)
<!-- END GENERATED -->

Whether a value is strictly negative.

## Details

- `true` for a value below zero, and `false` for `0` and for `-0` (the sign bit does not count); `BigNumber`, `Fraction` and `Complex` carry their own rules.
- An array or matrix input maps entry-wise, so the result keeps the shape with booleans.

## Examples

### Basic Examples

```ts
isNegative(-2); // => true
isNegative(0); // => false
```

## See Also

[`isPositive`](isPositive.md) is the mirror check, and [`isZero`](isZero.md) is the equality on zero this pair avoids.
