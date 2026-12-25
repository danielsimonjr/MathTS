# kaiserBesselDerived

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
kaiserBesselDerived(n: number, beta: number, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Kaiser-Bessel Derived (KBD) window.

## Details

- `kaiserBesselDerived(n, beta, opts?)` builds the KBD window, defined only for an even `n` with a symmetric window.
- It is the window that the MDCT of audio codecs uses.

## Examples

### Basic Examples

```ts
kaiserBesselDerived(4, 6); // => [0.12018188506540044, 0.9927518896996002, 0.9927518896996002, 0.12018188506540044]
```

## See Also

[`kaiserWindow`](kaiserWindow.md) is the parent Kaiser window.
