# formatClockTime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/measure-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/measure-text.ts)

**Surfaces:** functions export

**Usage**

```ts
formatClockTime(time: number | UnitInstance, options: MixedNotationOptions = {}): string
```

**See Also:** [`formatDMS`](formatDMS.md) · [`formatFeetInches`](formatFeetInches.md) · [`parseClockTime`](parseClockTime.md) · [`parseFeetInches`](parseFeetInches.md) · [`systemTime`](systemTime.md)
<!-- END GENERATED -->

Write a time in hours, minutes, and seconds.

## Details

- Takes a quantity with a unit of time, or a number of seconds.
- `digits` (default `6`) sets the digits after the point of the seconds.

## Examples

### Basic Examples

```ts
formatClockTime(unit(1.5, 'hour')); // => '1:30:00'
```

### Options

Rounded seconds can carry into the next minute.

```ts
formatClockTime(59.99, { digits: 1 }); // => '0:01:00'
```

## See Also

[`parseClockTime`](parseClockTime.md), [`formatDMS`](formatDMS.md), and [`formatFeetInches`](formatFeetInches.md).
