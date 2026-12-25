# flattopWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows.ts)

**Surfaces:** functions export

**Usage**

```ts
flattopWindow(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`blackmanHarrisWindow`](../b-1/blackmanHarrisWindow.md) · [`bohmanWindow`](../b-1/bohmanWindow.md) · [`cosineWindow`](../c-2/cosineWindow.md) · [`exponentialWindow`](../e/exponentialWindow.md) · [`gaussianWindow`](../g-h/gaussianWindow.md) · [`getWindow`](../g-h/getWindow.md) · [`kaiserWindow`](../k/kaiserWindow.md) · [`nuttallWindow`](../n-o/nuttallWindow.md)
<!-- END GENERATED -->

Flat-top window.

## Details

- `flattopWindow(n, opts?)` builds the 5-term cosine-sum window with the SciPy coefficients, whose spectrum has a flat passband at the cost of a wide main lobe.
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
flattopWindow(4); // => [-0.0004210510000000013, 0.1982105299999998, 0.19821053000000036, -0.0004210510000000013]
```

## See Also

[`blackmanHarrisWindow`](../b-1/blackmanHarrisWindow.md) is the 4-term window, and [`getWindow`](../g-h/getWindow.md) builds it by name.
