# bohmanWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows.ts)

**Surfaces:** functions export

**Usage**

```ts
bohmanWindow(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`blackmanHarrisWindow`](blackmanHarrisWindow.md) · [`cosineWindow`](../c-2/cosineWindow.md) · [`exponentialWindow`](../e/exponentialWindow.md) · [`flattopWindow`](../f-2/flattopWindow.md) · [`gaussianWindow`](../g-h/gaussianWindow.md) · [`getWindow`](../g-h/getWindow.md) · [`kaiserWindow`](../k/kaiserWindow.md) · [`nuttallWindow`](../n-o/nuttallWindow.md)
<!-- END GENERATED -->

Bohman window.

## Details

- `bohmanWindow(n, opts?)` builds the window that is a convolution of two half-cycles of a cosine, zero at both ends.
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
bohmanWindow(5); // => [0, 0.31830988618379075, 1, 0.31830988618379075, 0]
```

## See Also

[`parzenWindow`](../p-1/parzenWindow.md) is the piecewise-cubic window, and [`getWindow`](../g-h/getWindow.md) builds it by name.
