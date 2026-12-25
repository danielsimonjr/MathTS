# lanczos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
lanczos(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Lanczos (sinc) window.

## Details

- `lanczos(n, opts?)` builds `sinc(2i / (M - 1) - 1)`, sampled symmetrically across `[0, M - 1]` (`scipy.signal.windows.lanczos`).
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
lanczos(5); // => [0, 0.6366197723675814, 1, 0.6366197723675814, 0]
```

## See Also

[`lanczosWindow`](lanczosWindow.md) is the Wolfram domain form, and [`dirichletWindow`](../d-2/dirichletWindow.md) is the rectangular window of the same family.
