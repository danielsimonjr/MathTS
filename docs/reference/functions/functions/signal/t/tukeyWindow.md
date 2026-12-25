# tukeyWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows.ts)

**Surfaces:** functions export

**Usage**

```ts
tukeyWindow(n: number, alpha: number = 0.5, opts?: WindowOptions): number[]
```

**See Also:** [`blackmanHarrisWindow`](../b-1/blackmanHarrisWindow.md) · [`bohmanWindow`](../b-1/bohmanWindow.md) · [`cosineWindow`](../c-2/cosineWindow.md) · [`exponentialWindow`](../e/exponentialWindow.md) · [`flattopWindow`](../f-2/flattopWindow.md) · [`gaussianWindow`](../g-h/gaussianWindow.md) · [`getWindow`](../g-h/getWindow.md) · [`kaiserWindow`](../k/kaiserWindow.md)
<!-- END GENERATED -->

Tukey (tapered cosine) window.

## Details

- `tukeyWindow(n, alpha?, opts?)` builds the cosine-tapered window.
- `alpha` in `[0, 1]` (default 0.5) tapers the fraction `alpha / 2` of each end: 0 gives the rectangular window and 1 gives Hann.

## Examples

### Basic Examples

```ts
tukeyWindow(5, 0); // => [1, 1, 1, 1, 1]
```

## See Also

[`getWindow`](../g-h/getWindow.md) builds it by name, and [`cosineWindow`](../c-2/cosineWindow.md) is the pure cosine window.
