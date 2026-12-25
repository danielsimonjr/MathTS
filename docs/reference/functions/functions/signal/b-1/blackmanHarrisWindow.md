# blackmanHarrisWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows.ts)

**Surfaces:** functions export

**Usage**

```ts
blackmanHarrisWindow(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`bohmanWindow`](bohmanWindow.md) · [`cosineWindow`](../c-2/cosineWindow.md) · [`exponentialWindow`](../e/exponentialWindow.md) · [`flattopWindow`](../f-2/flattopWindow.md) · [`gaussianWindow`](../g-h/gaussianWindow.md) · [`getWindow`](../g-h/getWindow.md) · [`kaiserWindow`](../k/kaiserWindow.md) · [`nuttallWindow`](../n-o/nuttallWindow.md)
<!-- END GENERATED -->

Blackman-Harris 4-term window.

## Details

- `blackmanHarrisWindow(n, opts?)` builds the 4-term cosine-sum window with the SciPy coefficients.
- `opts` carries `sym` (default `true`); `sym: false` builds the DFT-periodic form.

## Examples

### Basic Examples

```ts
blackmanHarrisWindow(4); // => [0.000060000000000001025, 0.5205749999999999, 0.5205750000000002, 0.000060000000000001025]
```

## See Also

[`nuttallWindow`](../n-o/nuttallWindow.md) is the Blackman-Nuttall 4-term window, and [`flattopWindow`](../f-2/flattopWindow.md) is the 5-term flat-top window.
