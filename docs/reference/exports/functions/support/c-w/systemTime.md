# systemTime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/measure-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/measure-text.ts)

**Surfaces:** functions export

**Usage**

```ts
systemTime(): number
```

**See Also:** [`formatClockTime`](formatClockTime.md) · [`formatDMS`](formatDMS.md) · [`formatFeetInches`](formatFeetInches.md) · [`parseClockTime`](parseClockTime.md) · [`parseFeetInches`](parseFeetInches.md)
<!-- END GENERATED -->

The system clock time in seconds, to measure how long a calculation takes.

## Details

- Subtract two readings to get an elapsed time in seconds.
- The clock counts from an arbitrary start and never goes back.

## Examples

### Basic Examples

```ts
typeof systemTime(); // => 'number'
```

### Applications

Measure an interval with two readings from the same clock.

```ts
const start = systemTime();
const total = [3, 4, 5].reduce((sum, x) => sum + x, 0);
const elapsed = systemTime() - start;
total; // => 12
elapsed >= 0; // => true
```

## See Also

[`formatClockTime`](formatClockTime.md), [`parseClockTime`](parseClockTime.md), and [`config`](config.md).
