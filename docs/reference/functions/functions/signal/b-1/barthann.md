# barthann

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
barthann(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`barthannwin`](barthannwin.md) · [`bartlettHannWindow`](bartlettHannWindow.md) · [`blackmanNuttallWindow`](blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md) · [`dirichletWindow`](../d-2/dirichletWindow.md)
<!-- END GENERATED -->

Modified Bartlett-Hann window.

## Details

- `barthann(n, opts?)` builds the window `0.62 - 0.48 |i/(M-1) - 0.5| + 0.38 cos(2π(i/(M-1) - 0.5))`, a compromise of the Bartlett and Hann windows (`scipy.signal.windows.barthann`).
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
barthann(5); // => [0, 0.5, 1, 0.5, 0]
```

## See Also

[`bartlettHannWindow`](bartlettHannWindow.md) is the Wolfram version, and [`getWindow`](../g-h/getWindow.md) builds it by name.
