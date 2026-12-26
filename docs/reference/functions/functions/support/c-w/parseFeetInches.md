# parseFeetInches

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/measure-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/measure-text.ts)

**Surfaces:** functions export

**Usage**

```ts
parseFeetInches(text: string): UnitInstance
```

**See Also:** [`formatClockTime`](formatClockTime.md) · [`formatDMS`](formatDMS.md) · [`formatFeetInches`](formatFeetInches.md) · [`parseClockTime`](parseClockTime.md) · [`systemTime`](systemTime.md)
<!-- END GENERATED -->

Read a length from feet, inches, and a fraction.

## Details

- Accepts forms such as `6'`, `4.5"`, or `6' 4-1/2"`; a leading sign makes the length negative.
- Returns the length as a quantity of inches.

## Examples

### Basic Examples

```ts
parseFeetInches("6'").toString(); // => '72 in'
parseFeetInches('4.5"').toString(); // => '4.5 in'
```

## See Also

[`formatFeetInches`](formatFeetInches.md), [`parseClockTime`](parseClockTime.md), and [`formatDMS`](formatDMS.md).
