# taprect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
taprect(n: number, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Tapered rectangular window (Mathcad).

## Details

- `taprect(n, opts?)` applies a 20% raised-cosine taper (10% at each end, `costaper(n, 0.2)`) to a rectangular window (PTC Mathcad `taprect(n)`).
- `opts` carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
taprect(5); // => [0, 1, 1, 1, 0]
```

## See Also

[`costaper`](../c-2/costaper.md) takes the taper fraction as a parameter.
