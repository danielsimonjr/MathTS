# bartlettHannWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
bartlettHannWindow(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](barthann.md) · [`barthannwin`](barthannwin.md) · [`blackmanNuttallWindow`](blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md) · [`dirichletWindow`](../d-2/dirichletWindow.md)
<!-- END GENERATED -->

Bartlett-Hann window on the Wolfram domain.

## Details

- `bartlettHannWindow(n, opts?)` samples the Bartlett-Hann window on `[-1/2, 1/2]` as the Wolfram Language does; the result matches `barthann` for the same length here.
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
bartlettHannWindow(5); // => [0, 0.5, 1, 0.5, 0]
```

## See Also

[`barthann`](barthann.md) is the SciPy form of the same window.
