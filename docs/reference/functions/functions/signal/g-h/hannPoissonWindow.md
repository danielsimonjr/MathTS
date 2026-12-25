# hannPoissonWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
hannPoissonWindow(n: number, alpha: number = 1, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Hann-Poisson window on the Wolfram domain.

## Details

- `hannPoissonWindow(n, alpha?, opts?)` samples the product of the Hann window and the one-sided exponential `exp(-2 alpha |x|)` on `[-1/2, 1/2]`, with `alpha` (default 1).
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
hannPoissonWindow(5).length; // => 5
```

## See Also

[`poissonWindow`](../p-1/poissonWindow.md) is the exponential window alone, and [`cauchyWindow`](../c-1/cauchyWindow.md) decays algebraically.
