# polyline

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/power-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/power-series.ts)

**Surfaces:** functions export

**Usage**

```ts
polyline(off: number, scl: number): number[]
```

**See Also:** [`conv`](../c-3/conv.md) · [`deconv`](../d-1/deconv.md) · [`polycompanion`](polycompanion.md) · [`polydiv`](polydiv.md) · [`polyint`](polyint.md) · [`polymulx`](polymulx.md) · [`polypow`](polypow.md) · [`polysub`](../p-3/polysub.md)
<!-- END GENERATED -->

Ascending coefficients of the linear polynomial `off + scl * x`.

## Details

- `off`, `scl` — Intercept and slope; `scl === 0` gives `[off]`.

## Examples

### Basic Examples

```ts
polyline(3, 2); // => [3, 2]
```

## See Also

[`legline`](../l-2/legline.md) and the family [`line`](../../../plot/charts/b-u/line.md) functions map domains.
