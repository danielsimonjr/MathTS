# finddelay

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/correlation/signal-alignment.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/correlation/signal-alignment.ts)

**Surfaces:** functions export

**Usage**

```ts
finddelay(x: SignalInput, y: SignalInput, maxLag?: number): number
```

**See Also:** [`alignsignals`](../a/alignsignals.md)
<!-- END GENERATED -->

Delay of `y` relative to `x`.

## Details

- `finddelay(x, y, maxLag?)` returns the shift with the largest absolute normalized cross-correlation; it is positive when `y` lags `x`.
- `maxLag` defaults to `max(x.length, y.length) - 1`.
- Of several equal maxima the one closest to 0 wins, and uncorrelated signals give 0.

## Examples

### Basic Examples

```ts
finddelay([1, 2, 3], [0, 0, 1, 2, 3]); // => 2
```

## See Also

[`alignsignals`](../a/alignsignals.md) shifts the signals themselves.
