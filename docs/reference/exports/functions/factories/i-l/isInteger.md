# isInteger

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
isInteger(number)
isInteger(BigNumber)
isInteger(bigint)
isInteger(Fraction)
isInteger(Array)
isInteger(Matrix)
```

**See Also:** [`concat`](../a-c/concat.md) · [`csAmd`](../a-c/csAmd.md) · [`csCounts`](../a-c/csCounts.md) · [`csSqr`](../a-c/csSqr.md) · [`csSymperm`](../a-c/csSymperm.md) · [`inv`](inv.md) · [`lsolve`](lsolve.md) · [`lsolveAll`](lsolveAll.md)
<!-- END GENERATED -->

Whether a value is an integer.

## Details

- `true` for a whole number, a whole `BigNumber` or `Fraction`, and `false` for a fractional value; a `NaN` is not an integer.
- An array or matrix input maps entry-wise, so the result keeps the shape with booleans.

## Examples

### Basic Examples

```ts
isInteger(3); // => true
isInteger(3.5); // => false
```

## See Also

[`isNumeric`](isNumeric.md) accepts the numeric datatypes before this guard narrows to whole values.
