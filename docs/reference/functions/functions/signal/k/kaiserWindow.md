# kaiserWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows.ts)

**Surfaces:** functions export

**Usage**

```ts
kaiserWindow(n: number, beta: number, opts?: WindowOptions): number[]
```

**See Also:** [`blackmanHarrisWindow`](../b-1/blackmanHarrisWindow.md) · [`bohmanWindow`](../b-1/bohmanWindow.md) · [`cosineWindow`](../c-2/cosineWindow.md) · [`exponentialWindow`](../e/exponentialWindow.md) · [`flattopWindow`](../f-2/flattopWindow.md) · [`gaussianWindow`](../g-h/gaussianWindow.md) · [`getWindow`](../g-h/getWindow.md) · [`nuttallWindow`](../n-o/nuttallWindow.md)
<!-- END GENERATED -->

Kaiser window with shape parameter beta.

## Details

- `kaiserWindow(n, beta, opts?)` builds the window `I0(β sqrt(1 - r²)) / I0(β)` with `r = (i - (n-1)/2) / ((n-1)/2)`.
- `beta = 0` gives the rectangular window; a larger `beta` narrows the main lobe.
- `opts` carries `sym` (default `true`, symmetric): `sym: false` (or `{ fftbins: true }`) builds the DFT-periodic form.

## Examples

### Basic Examples

```ts
kaiserWindow(5, 0); // => [1, 1, 1, 1, 1]
```

### Scope

```ts
kaiserWindow(4, 6); // => [0.01487333710476321, 0.7318954153978212, 0.7318954153978212, 0.01487333710476321]
```

## See Also

[`getWindow`](../g-h/getWindow.md) builds this window by name, and [`gaussianWindow`](../g-h/gaussianWindow.md) is the Gaussian window.
