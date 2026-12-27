# kelvinBeip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts)

**Surfaces:** functions export

**Usage**

```ts
kelvinBeip(x: f64): f64
kelvinBeip(nu: f64, x: f64): f64
kelvinBeip(a: f64, b?: f64): f64
```

**See Also:** [`barnesG`](../b/barnesG.md) · [`kelvin`](kelvin.md) · [`kelvinBei`](kelvinBei.md) · [`kelvinBer`](kelvinBer.md) · [`kelvinBerp`](kelvinBerp.md) · [`kelvinKei`](kelvinKei.md) · [`kelvinKeip`](kelvinKeip.md) · [`kelvinKer`](kelvinKer.md)
<!-- END GENERATED -->

Derivative `bei'(x)`, or `bei'_nu(x)` at an arbitrary order.

## Details

- Companion of `kelvinBei`.

## Examples

### Basic Examples

```ts
kelvinBeip(1); // => 0.4973965114680977
```

## See Also

[`kelvinBei`](kelvinBei.md).
