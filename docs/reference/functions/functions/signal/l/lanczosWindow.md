# lanczosWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
lanczosWindow(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Lanczos window on the Wolfram domain.

## Details

- `lanczosWindow(n, opts?)` samples the Lanczos (sinc) window on `[-1/2, 1/2]` as the Wolfram Language does; the result matches `lanczos` for the same length here.
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
lanczosWindow(5); // => [0, 0.6366197723675814, 1, 0.6366197723675814, 0]
```

## See Also

[`lanczos`](lanczos.md) is the SciPy form of the same window.
