# kelvinBer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts)

**Surfaces:** functions export

**Usage**

```ts
kelvinBer(x: f64): f64
kelvinBer(nu: f64, x: f64): f64
kelvinBer(a: f64, b?: f64): f64
```

**See Also:** [`barnesG`](../b/barnesG.md) · [`kelvin`](kelvin.md) · [`kelvinBei`](kelvinBei.md) · [`kelvinBeip`](kelvinBeip.md) · [`kelvinBerp`](kelvinBerp.md) · [`kelvinKei`](kelvinKei.md) · [`kelvinKeip`](kelvinKeip.md) · [`kelvinKer`](kelvinKer.md)
<!-- END GENERATED -->

Kelvin function `ber(x)`, or `ber_nu(x)` at an arbitrary order.

## Details

- `Re J_nu(x e^(3 pi i/4))` scaled by the exponential of the order-dependent factor; the 2-argument form takes the order as the second argument.

## Examples

### Basic Examples

```ts
kelvinBer(1); // => 0.984381781213087
```

### Scope

```ts
kelvinBer(1, 1); // => -0.3958682610197114
```

## See Also

[`kelvinBei`](kelvinBei.md), [`kelvinBerp`](kelvinBerp.md).
