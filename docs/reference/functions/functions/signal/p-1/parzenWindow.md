# parzenWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows.ts)

**Surfaces:** functions export

**Usage**

```ts
parzenWindow(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`blackmanHarrisWindow`](../b-1/blackmanHarrisWindow.md) · [`bohmanWindow`](../b-1/bohmanWindow.md) · [`cosineWindow`](../c-2/cosineWindow.md) · [`exponentialWindow`](../e/exponentialWindow.md) · [`flattopWindow`](../f-2/flattopWindow.md) · [`gaussianWindow`](../g-h/gaussianWindow.md) · [`getWindow`](../g-h/getWindow.md) · [`kaiserWindow`](../k/kaiserWindow.md)
<!-- END GENERATED -->

Parzen window.

## Details

- `parzenWindow(n, opts?)` builds the piecewise-cubic window.
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
parzenWindow(5); // => [0.016, 0.424, 1, 0.424, 0.01599999999999999]
```

## See Also

[`bohmanWindow`](../b-1/bohmanWindow.md) is the other smooth window here, and [`getWindow`](../g-h/getWindow.md) builds it by name.
