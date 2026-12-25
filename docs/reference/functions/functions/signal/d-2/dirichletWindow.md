# dirichletWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
dirichletWindow(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Dirichlet (rectangular) window on the Wolfram domain.

## Details

- `dirichletWindow(n, opts?)` samples the rectangular window on `[-1/2, 1/2]`, which gives all ones (`scipy.signal.windows.boxcar`).
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
dirichletWindow(5); // => [1, 1, 1, 1, 1]
```

## See Also

[`poissonWindow`](../p-1/poissonWindow.md) and [`cauchyWindow`](../c-1/cauchyWindow.md) are the Wolfram windows that taper.
