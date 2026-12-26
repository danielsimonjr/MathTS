# kelvinKei

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts)

**Surfaces:** functions export

**Usage**

```ts
kelvinKei(x: f64): f64
kelvinKei(nu: f64, x: f64): f64
kelvinKei(a: f64, b?: f64): f64
```

**See Also:** [`barnesG`](../b/barnesG.md) · [`kelvin`](kelvin.md) · [`kelvinBei`](kelvinBei.md) · [`kelvinBeip`](kelvinBeip.md) · [`kelvinBer`](kelvinBer.md) · [`kelvinBerp`](kelvinBerp.md) · [`kelvinKeip`](kelvinKeip.md) · [`kelvinKer`](kelvinKer.md)
<!-- END GENERATED -->

Kelvin function `kei(x)`, or `kei_nu(x)` at an arbitrary order.

## Details

- The imaginary partner of `kelvinKer`.

## Examples

### Basic Examples

```ts
kelvinKei(1); // => -0.49499463651871983
```

## See Also

[`kelvinKer`](kelvinKer.md).
