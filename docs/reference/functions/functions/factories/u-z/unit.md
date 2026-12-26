# unit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-12.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-12.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
unit(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
unit(...args: unknown[]): unknown
```

**See Also:** [`ifft`](../i-l/ifft.md)
<!-- END GENERATED -->

Build a unit from a value and a unit string.

## Details

- `unit(5, 'm')` builds the quantity `5 m`; the value may be a number, `BigNumber` or `Fraction` (the unit keeps that datatype), and `unit('5 m')` parses the single-argument text form.
- `unit('m')` with no number builds the valueless unit, the carrier for unit arithmetic on symbols.
- Unit strings accept the compound and prefixed forms the unit registry knows; an unknown spelling throws.

## Examples

### Basic Examples

```ts
unit(5, 'm').toString(); // => "5 m"
unit('5 m').toString(); // => "5 m"
unit('m').toString(); // => "m"
```

## See Also

[`splitUnit`](../s-t/splitUnit.md) divides one unit across parts, and [`unit`](unit.md) conversions ([`to`](../../typed/t-1/to.md), `in`) live in the unit registry.
