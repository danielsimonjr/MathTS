# exponentialWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows.ts)

**Surfaces:** functions export

**Usage**

```ts
exponentialWindow(n: number, tau: number, opts?: WindowOptions): number[]
```

**See Also:** [`blackmanHarrisWindow`](../b-1/blackmanHarrisWindow.md) · [`bohmanWindow`](../b-1/bohmanWindow.md) · [`cosineWindow`](../c-2/cosineWindow.md) · [`flattopWindow`](../f-2/flattopWindow.md) · [`gaussianWindow`](../g-h/gaussianWindow.md) · [`getWindow`](../g-h/getWindow.md) · [`kaiserWindow`](../k/kaiserWindow.md) · [`nuttallWindow`](../n-o/nuttallWindow.md)
<!-- END GENERATED -->

Exponential (two-sided) window.

## Details

- `exponentialWindow(n, tau, opts?)` builds the window `exp(-|i - center| / tau)`, centred on `(n - 1) / 2`.
- `tau` is the decay constant and must be positive.

## Examples

### Basic Examples

```ts
exponentialWindow(5, 1); // => [0.1353352832366127, 0.36787944117144233, 1, 0.36787944117144233, 0.1353352832366127]
```

## See Also

[`gaussianWindow`](../g-h/gaussianWindow.md) decays quadratically instead of linearly.
