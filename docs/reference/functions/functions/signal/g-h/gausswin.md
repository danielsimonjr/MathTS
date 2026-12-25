# gausswin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
gausswin(n: number, alpha: number = 2.5, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Gaussian window with the MATLAB width factor.

## Details

- `gausswin(n, alpha?, opts?)` builds `exp(-0.5 · (alpha · (i - (M-1)/2) / ((M-1)/2))²)`, which equals `gaussianWindow(n, (M - 1) / (2 alpha))`.
- `alpha` defaults to 2.5 for the MATLAB `gausswin(L, alpha)` convention.

## Examples

### Basic Examples

```ts
gausswin(5); // => [0.04393693362340742, 0.45783336177161427, 1, 0.45783336177161427, 0.04393693362340742]
```

## See Also

[`gaussianWindow`](gaussianWindow.md) takes the standard deviation directly.
