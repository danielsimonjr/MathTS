# generalHamming

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
generalHamming(n: number, alpha: number, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Generalized Hamming window.

## Details

- `generalHamming(n, alpha, opts?)` builds the two-term window that equals `generalCosine(n, [alpha, 1 - alpha])`, matching `scipy.signal.windows.general_hamming`.
- `alpha = 0.54` gives the classic Hamming window.

## Examples

### Basic Examples

```ts
generalHamming(4, 0.5); // => [0, 0.75, 0.75, 0]
```

## See Also

[`generalCosine`](generalCosine.md) is the general form.
