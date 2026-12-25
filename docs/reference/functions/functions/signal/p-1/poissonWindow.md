# poissonWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
poissonWindow(n: number, alpha: number = 3, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Poisson (exponential) window on the Wolfram domain.

## Details

- `poissonWindow(n, alpha?, opts?)` samples the window `exp(-2 alpha |x|)` on `[-1/2, 1/2]`, with `alpha` (default 3).
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
poissonWindow(5); // => [0.049787068367863944, 0.22313016014842982, 1, 0.22313016014842982, 0.049787068367863944]
```

## See Also

[`exponentialWindow`](../e/exponentialWindow.md) is the SciPy form with the decay constant in samples, and [`cauchyWindow`](../c-1/cauchyWindow.md) decays algebraically.
