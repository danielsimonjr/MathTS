# generalCosine

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
generalCosine(n: number, a: readonly number[], opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Generalized cosine window from coefficients.

## Details

- `generalCosine(n, a, opts?)` builds `w[i] = Σ (-1)^k a[k] cos(2πki / (M - 1))`, matching `scipy.signal.windows.general_cosine`.
- Many named windows are `generalCosine` windows with fixed coefficients, such as Hamming (`[0.54, 0.46]`).

## Examples

### Basic Examples

```ts
generalCosine(4, [0.5, 0.5]); // => [0, 0.75, 0.75, 0]
```

## See Also

[`generalHamming`](generalHamming.md) is the two-term case, and [`getWindow`](getWindow.md) names the fixed-coefficient windows.
