# kelvinKerp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts)

**Surfaces:** functions export

**Usage**

```ts
kelvinKerp(x: f64): f64
kelvinKerp(nu: f64, x: f64): f64
kelvinKerp(a: f64, b?: f64): f64
```

**See Also:** [`barnesG`](../b/barnesG.md) · [`kelvin`](kelvin.md) · [`kelvinBei`](kelvinBei.md) · [`kelvinBeip`](kelvinBeip.md) · [`kelvinBer`](kelvinBer.md) · [`kelvinBerp`](kelvinBerp.md) · [`kelvinKei`](kelvinKei.md) · [`kelvinKeip`](kelvinKeip.md)
<!-- END GENERATED -->

Derivative `ker'(x)`, or `ker'_nu(x)` at an arbitrary order.

## Details

- Companion of `kelvinKer`.

## Examples

### Basic Examples

```ts
kelvinKerp(1); // => -0.6946038911006903
```

## See Also

[`kelvinKer`](kelvinKer.md).
