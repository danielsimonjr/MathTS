# generalGaussian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
generalGaussian(n: number, p: number, sig: number, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Generalized Gaussian window.

## Details

- `generalGaussian(n, p, sig, opts?)` builds `exp(-0.5 |(i - (M-1)/2) / sig|^(2p))`, matching `scipy.signal.windows.general_gaussian`.
- `p = 1` gives the plain Gaussian window and `p = 2` one with the exponential square form.

## Examples

### Basic Examples

```ts
generalGaussian(5, 1, 1); // => [0.1353352832366127, 0.6065306597126334, 1, 0.6065306597126334, 0.1353352832366127]
```

## See Also

[`gausswin`](gausswin.md) is the `p = 1` case of the MATLAB width factor.
