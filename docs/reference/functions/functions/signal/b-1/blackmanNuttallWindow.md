# blackmanNuttallWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
blackmanNuttallWindow(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](barthann.md) · [`barthannwin`](barthannwin.md) · [`bartlettHannWindow`](bartlettHannWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md) · [`dirichletWindow`](../d-2/dirichletWindow.md)
<!-- END GENERATED -->

Blackman-Nuttall 4-term window.

## Details

- `blackmanNuttallWindow(n, opts?)` builds the 4-term cosine-sum window with the coefficients `[0.3635819, 0.4891775, 0.1365995, 0.0106411]`.
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
blackmanNuttallWindow(4); // => [0.0003628000000000381, 0.5292297999999999, 0.5292298000000004, 0.0003628000000000381]
```

## See Also

[`nuttallWindow`](../n-o/nuttallWindow.md) is the alias by the shorter name, and [`blackmanHarrisWindow`](blackmanHarrisWindow.md) is the SciPy 4-term window.
