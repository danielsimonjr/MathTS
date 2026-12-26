# splitUnit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-11.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-11.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
splitUnit(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
splitUnit(...args: unknown[]): unknown
```

**See Also:** [`fft`](../d-h/fft.md) · [`leafCount`](../i-l/leafCount.md) · [`resolve`](../m-r/resolve.md) · [`simplifyConstant`](simplifyConstant.md) · [`substitute`](substitute.md)
<!-- END GENERATED -->

Split a unit into a list of units, keeping the value.

## Details

- `splitUnit(unit, parts)` rewrites the unit value across the named parts without changing what the unit measures: `unit(1, 'h')` split into `['min', 's']` reads `60 min,0 s`.
- The leftover of the last part keeps the remainder, so the parts' total equals the input value exactly.

## Examples

### Basic Examples

```ts
splitUnit(unit(1, 'h'), ['min', 's']).toString(); // => "60 min,0 s"
```

## See Also

[`unit`](../u-z/unit.md) builds the unit this one splits, and [`to`](../../typed/t-1/to.md) converts a unit into exactly one other unit.
