# formatDMS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/measure-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/measure-text.ts)

**Surfaces:** functions export

**Usage**

```ts
formatDMS(angle: number | UnitInstance, options: MixedNotationOptions = {}): string
```

**See Also:** [`formatClockTime`](formatClockTime.md) · [`formatFeetInches`](formatFeetInches.md) · [`parseClockTime`](parseClockTime.md) · [`parseFeetInches`](parseFeetInches.md) · [`systemTime`](systemTime.md)
<!-- END GENERATED -->

Write an angle in degrees, minutes, and seconds.

## Details

- Takes a quantity with a unit of angle, or a number of degrees.
- `digits` (default `6`) sets the digits after the point of the seconds.

## Examples

### Basic Examples

```ts
formatDMS(-0.5); // => "-0° 30' 0\""
```

## See Also

[`formatClockTime`](formatClockTime.md), [`formatFeetInches`](formatFeetInches.md), and [`parseClockTime`](parseClockTime.md).
