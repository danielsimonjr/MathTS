# chebwin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
chebwin(n: number, at: number = 100, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](cauchyWindow.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md) · [`dirichletWindow`](../d-2/dirichletWindow.md)
<!-- END GENERATED -->

Dolph-Chebyshev window.

## Details

- `chebwin(n, at?, opts?)` builds the window whose sidelobes are all at the level `at` dB below the main lobe (default 100), evaluating the Chebyshev polynomial samples analytically in frequency space (`scipy.signal.windows.chebwin`.
- `at` must be positive; `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
chebwin(5).length; // => 5
```

## See Also

[`getWindow`](../g-h/getWindow.md) builds it by name, and [`taylorWindow`](../t/taylorWindow.md) gives nearly constant-level sidelobes instead.
