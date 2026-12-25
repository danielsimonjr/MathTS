# connesWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
connesWindow(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`costaper`](costaper.md) · [`dirichletWindow`](../d-2/dirichletWindow.md)
<!-- END GENERATED -->

Connes window on the Wolfram domain.

## Details

- `connesWindow(n, opts?)` samples the window `(1 - 4x^2)^2` on `[-1/2, 1/2]` as the Wolfram Language does.
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
connesWindow(5); // => [0, 0.5625, 1, 0.5625, 0]
```

## See Also

[`welchWindow`](../w-y/welchWindow.md) is the quadratic parabola of the same family.
