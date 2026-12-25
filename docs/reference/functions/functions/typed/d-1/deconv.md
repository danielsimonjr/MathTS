# deconv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/power-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/power-series.ts)

**Surfaces:** functions export

**Usage**

```ts
deconv(u: RealVectorInput, v: RealVectorInput, options?: DeconvOptions): DeconvResult
```

**See Also:** [`conv`](../c-3/conv.md) · [`polycompanion`](../p-2/polycompanion.md) · [`polydiv`](../p-2/polydiv.md) · [`polyint`](../p-2/polyint.md) · [`polyline`](../p-2/polyline.md) · [`polymulx`](../p-2/polymulx.md) · [`polypow`](../p-2/polypow.md) · [`polysub`](../p-3/polysub.md)
<!-- END GENERATED -->

MATLAB deconvolution: `u = conv(v, q) + r`.

## Details

- `u`, `v` — Dividend and divisor (MATLAB conventions).
- Returns `{ quotient, remainder }`.

## Examples

### Basic Examples

```ts
deconv([1, 2, 1], [1, 1]); // => { quotient: [1, 1], remainder: [0, 0, 0] }
```

## See Also

[[`polydiv`](../p-2/polydiv.md)](../p-2/polydiv.md) returns the same pair in ascending conventions.
