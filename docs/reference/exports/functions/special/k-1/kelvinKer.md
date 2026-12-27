# kelvinKer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts)

**Surfaces:** functions export

**Usage**

```ts
kelvinKer(x: f64): f64
kelvinKer(nu: f64, x: f64): f64
kelvinKer(a: f64, b?: f64): f64
```

**See Also:** [`barnesG`](../b/barnesG.md) · [`kelvin`](kelvin.md) · [`kelvinBei`](kelvinBei.md) · [`kelvinBeip`](kelvinBeip.md) · [`kelvinBer`](kelvinBer.md) · [`kelvinBerp`](kelvinBerp.md) · [`kelvinKei`](kelvinKei.md) · [`kelvinKeip`](kelvinKeip.md)
<!-- END GENERATED -->

Kelvin function `ker(x)`, or `ker_nu(x)` at an arbitrary order.

## Details

- The decaying partner of `ber`/`bei`, from the complex Bessel `K`.

## Examples

### Basic Examples

```ts
kelvinKer(1); // => 0.2867062087283159
```

## See Also

[`kelvinKei`](kelvinKei.md).
