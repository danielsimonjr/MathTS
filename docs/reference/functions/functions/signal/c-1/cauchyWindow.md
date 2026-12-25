# cauchyWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
cauchyWindow(n: number, alpha: number = 3, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`chebwin`](chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md) · [`dirichletWindow`](../d-2/dirichletWindow.md)
<!-- END GENERATED -->

Cauchy (Abel) window on the Wolfram domain.

## Details

- `cauchyWindow(n, alpha?, opts?)` samples the window `1 / (1 + (2 alpha x)^2)` on `[-1/2, 1/2]` as the Wolfram Language does, with `alpha` (default 3).
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
cauchyWindow(5).length; // => 5
```

## See Also

[`poissonWindow`](../p-1/poissonWindow.md) decays exponentially instead.
