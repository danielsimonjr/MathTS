# triang

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
triang(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Triangular window.

## Details

- `triang(n, opts?)` builds the triangular window with nonzero endpoints: `2 / (M + 1)` for odd `M` and `1 / M` for even `M`, unlike the Bartlett window, whose endpoints are 0 (`scipy.signal.windows.triang`).
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
triang(5); // => [0.3333333333333333, 0.6666666666666666, 1, 0.6666666666666666, 0.3333333333333333]
```

### Scope

```ts
triang(4); // => [0.25, 0.75, 0.75, 0.25]
```

## See Also

[`getWindow`](../g-h/getWindow.md) builds it by name.
