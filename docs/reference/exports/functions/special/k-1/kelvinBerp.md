# kelvinBerp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts)

**Surfaces:** functions export

**Usage**

```ts
kelvinBerp(x: f64): f64
kelvinBerp(nu: f64, x: f64): f64
kelvinBerp(a: f64, b?: f64): f64
```

**See Also:** [`barnesG`](../b/barnesG.md) · [`kelvin`](kelvin.md) · [`kelvinBei`](kelvinBei.md) · [`kelvinBeip`](kelvinBeip.md) · [`kelvinBer`](kelvinBer.md) · [`kelvinKei`](kelvinKei.md) · [`kelvinKeip`](kelvinKeip.md) · [`kelvinKer`](kelvinKer.md)
<!-- END GENERATED -->

Derivative `ber'(x)`, or `ber'_nu(x)` at an arbitrary order.

## Details

- Companion of `kelvinBer` in the same series evaluation.

## Examples

### Basic Examples

```ts
kelvinBerp(1); // => -0.06244575217903101
```

## See Also

[`kelvinBer`](kelvinBer.md).
