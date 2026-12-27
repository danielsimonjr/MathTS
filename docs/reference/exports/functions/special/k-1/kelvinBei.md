# kelvinBei

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts)

**Surfaces:** functions export

**Usage**

```ts
kelvinBei(x: f64): f64
kelvinBei(nu: f64, x: f64): f64
kelvinBei(a: f64, b?: f64): f64
```

**See Also:** [`barnesG`](../b/barnesG.md) · [`kelvin`](kelvin.md) · [`kelvinBeip`](kelvinBeip.md) · [`kelvinBer`](kelvinBer.md) · [`kelvinBerp`](kelvinBerp.md) · [`kelvinKei`](kelvinKei.md) · [`kelvinKeip`](kelvinKeip.md) · [`kelvinKer`](kelvinKer.md)
<!-- END GENERATED -->

Kelvin function `bei(x)`, or `bei_nu(x)` at an arbitrary order.

## Details

- `Im J_nu(x e^(3 pi i/4))` of the same complex Bessel value as `kelvinBer`.

## Examples

### Basic Examples

```ts
kelvinBei(1); // => 0.24956604003665972
```

## See Also

[`kelvinBer`](kelvinBer.md).
