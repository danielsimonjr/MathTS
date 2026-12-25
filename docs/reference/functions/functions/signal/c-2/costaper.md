# costaper

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
costaper(n: number, p: number = 0.5, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](connesWindow.md) · [`dirichletWindow`](../d-2/dirichletWindow.md)
<!-- END GENERATED -->

Raised-cosine taper window.

## Details

- `costaper(n, p?, opts?)` tapers the fraction `p` (`0 <= p <= 1`, default 0.5) of the window length with a raised cosine, holding the middle flat (PTC Mathcad `costaper(n, p)`).
- It is the Tukey window with `alpha = p`.

## Examples

### Basic Examples

```ts
costaper(5, 0.5); // => [0, 1, 1, 1, 0]
```

## See Also

[`taprect`](../t/taprect.md) fixes the taper fraction at 0.2, and [`tukeyWindow`](../t/tukeyWindow.md) is the SciPy form.
