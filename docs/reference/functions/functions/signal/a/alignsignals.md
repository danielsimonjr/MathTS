# alignsignals

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/correlation/signal-alignment.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/correlation/signal-alignment.ts)

**Surfaces:** functions export

**Usage**

```ts
alignsignals(x: SignalInput, y: SignalInput, opts?: AlignsignalsOptions): AlignsignalsResult
```

**See Also:** [`finddelay`](../f-1/finddelay.md)
<!-- END GENERATED -->

Align two signals by delaying the earlier one.

## Details

- `alignsignals(x, y, opts?)` finds the delay of `y` relative to `x` with `finddelay` and pads the earlier signal with leading zeros.
- Options: `maxLag` (default `max(x.length, y.length) - 1`) and `truncate` (keep the length of the delayed signal by dropping the samples that shift out).
- The result is `{ x, y, delay }`.

## Examples

### Basic Examples

```ts
const r = alignsignals([1, 2, 3], [0, 0, 1, 2, 3]);
r.x; // => [0, 0, 1, 2, 3]
r.delay; // => 2
```

## See Also

[`finddelay`](../f-1/finddelay.md) gives the delay alone.
