# barthannwin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
barthannwin(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](barthann.md) · [`bartlettHannWindow`](bartlettHannWindow.md) · [`blackmanNuttallWindow`](blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md) · [`dirichletWindow`](../d-2/dirichletWindow.md)
<!-- END GENERATED -->

Modified Bartlett-Hann window (MATLAB name).

## Details

- `barthannwin(n, opts?)` is the MATLAB-name form of `barthann`: the same window, the same options.

## Examples

### Basic Examples

```ts
barthannwin(5); // => [0, 0.5, 1, 0.5, 0]
```

## See Also

[`barthann`](barthann.md) is the SciPy form.
