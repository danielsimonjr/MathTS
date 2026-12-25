# cosineWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows.ts)

**Surfaces:** functions export

**Usage**

```ts
cosineWindow(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`blackmanHarrisWindow`](../b-1/blackmanHarrisWindow.md) · [`bohmanWindow`](../b-1/bohmanWindow.md) · [`exponentialWindow`](../e/exponentialWindow.md) · [`flattopWindow`](../f-2/flattopWindow.md) · [`gaussianWindow`](../g-h/gaussianWindow.md) · [`getWindow`](../g-h/getWindow.md) · [`kaiserWindow`](../k/kaiserWindow.md) · [`nuttallWindow`](../n-o/nuttallWindow.md)
<!-- END GENERATED -->

Cosine (half-sine) window.

## Details

- `cosineWindow(n, opts?)` builds the window `sin(π (i + 0.5) / M)` of half a cosine cycle.
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
cosineWindow(4); // => [0.3826834323650898, 0.9238795325112867, 0.9238795325112867, 0.3826834323650899]
```

## See Also

[`tukeyWindow`](../t/tukeyWindow.md) tapers only the ends, and [`getWindow`](../g-h/getWindow.md) builds it by name.
