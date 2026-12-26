# parseClockTime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/measure-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/measure-text.ts)

**Surfaces:** functions export

**Usage**

```ts
parseClockTime(text: string): UnitInstance
```

**See Also:** [`formatClockTime`](formatClockTime.md) · [`formatDMS`](formatDMS.md) · [`formatFeetInches`](formatFeetInches.md) · [`parseFeetInches`](parseFeetInches.md) · [`systemTime`](systemTime.md)
<!-- END GENERATED -->

Read a time from `hours:minutes:seconds` or `minutes:seconds`.

## Details

- Returns the time as a quantity; a leading sign makes the whole time negative.
- Throws a `RangeError` when the text is not a time or a part after the first is 60 or more.

## Examples

### Basic Examples

```ts
parseClockTime('1:30:15.5').toString(); // => '5.4155 ks'
```

### Scope

A two-part value gives minutes and seconds. The minus sign applies to the whole duration.

```ts
parseClockTime('-1:30').toNumeric('s'); // => -90
```

## See Also

[`formatClockTime`](formatClockTime.md), [`parseFeetInches`](parseFeetInches.md), and [`formatDMS`](formatDMS.md).
