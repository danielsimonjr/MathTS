# formatFeetInches

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/measure-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/measure-text.ts)

**Surfaces:** functions export

**Usage**

```ts
formatFeetInches(length: UnitInstance, options: FeetInchesOptions = {}): string
```

**See Also:** [`formatClockTime`](formatClockTime.md) · [`formatDMS`](formatDMS.md) · [`parseClockTime`](parseClockTime.md) · [`parseFeetInches`](parseFeetInches.md) · [`systemTime`](systemTime.md)
<!-- END GENERATED -->

Write a length in feet, inches, and a fraction of an inch.

## Details

- Takes a quantity with a unit of length; the fraction is reduced to lowest terms.
- `denominator` (default `64`) rounds the length to that part of an inch.

## Examples

### Basic Examples

```ts
formatFeetInches(unit(76.5, 'in')); // => "6' 4-1/2\""
```

## See Also

[`parseFeetInches`](parseFeetInches.md), [`formatDMS`](formatDMS.md), and [`formatClockTime`](formatClockTime.md).
