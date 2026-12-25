# nuttallWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows.ts)

**Surfaces:** functions export

**Usage**

```ts
nuttallWindow(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`blackmanHarrisWindow`](../b-1/blackmanHarrisWindow.md) · [`bohmanWindow`](../b-1/bohmanWindow.md) · [`cosineWindow`](../c-2/cosineWindow.md) · [`exponentialWindow`](../e/exponentialWindow.md) · [`flattopWindow`](../f-2/flattopWindow.md) · [`gaussianWindow`](../g-h/gaussianWindow.md) · [`getWindow`](../g-h/getWindow.md) · [`kaiserWindow`](../k/kaiserWindow.md)
<!-- END GENERATED -->

Nuttall 4-term window.

## Details

- `nuttallWindow(n, opts?)` builds the window that MATLAB calls the Blackman-Nuttall window, with its 4-term cosine-sum coefficients.
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
nuttallWindow(4); // => [0.0003628000000000381, 0.5292297999999999, 0.5292298000000004, 0.0003628000000000381]
```

## See Also

[`blackmanHarrisWindow`](../b-1/blackmanHarrisWindow.md) is the other 4-term window, and [`getWindow`](../g-h/getWindow.md) builds it by name.
