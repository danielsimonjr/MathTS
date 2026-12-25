# gaussianWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows.ts)

**Surfaces:** functions export

**Usage**

```ts
gaussianWindow(n: number, std: number, opts?: WindowOptions): number[]
```

**See Also:** [`blackmanHarrisWindow`](../b-1/blackmanHarrisWindow.md) · [`bohmanWindow`](../b-1/bohmanWindow.md) · [`cosineWindow`](../c-2/cosineWindow.md) · [`exponentialWindow`](../e/exponentialWindow.md) · [`flattopWindow`](../f-2/flattopWindow.md) · [`getWindow`](getWindow.md) · [`kaiserWindow`](../k/kaiserWindow.md) · [`nuttallWindow`](../n-o/nuttallWindow.md)
<!-- END GENERATED -->

Gaussian window.

## Details

- `gaussianWindow(n, std, opts?)` builds `exp(-(i - (n-1)/2)² / (2 std²))`, with `std` in samples and positive.
- `opts` carries `sym` (default `true`); `sym: false` builds the DFT-periodic form.

## Examples

### Basic Examples

```ts
gaussianWindow(5, 1); // => [0.1353352832366127, 0.6065306597126334, 1, 0.6065306597126334, 0.1353352832366127]
```

## See Also

[`kaiserWindow`](../k/kaiserWindow.md) is the parameterized alternative, and [`getWindow`](getWindow.md) builds it by name.
