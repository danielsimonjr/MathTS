# kelvinKeip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts)

**Surfaces:** functions export

**Usage**

```ts
kelvinKeip(x: f64): f64
kelvinKeip(nu: f64, x: f64): f64
kelvinKeip(a: f64, b?: f64): f64
```

**See Also:** [`barnesG`](../b/barnesG.md) · [`kelvin`](kelvin.md) · [`kelvinBei`](kelvinBei.md) · [`kelvinBeip`](kelvinBeip.md) · [`kelvinBer`](kelvinBer.md) · [`kelvinBerp`](kelvinBerp.md) · [`kelvinKei`](kelvinKei.md) · [`kelvinKer`](kelvinKer.md)
<!-- END GENERATED -->

Derivative `kei'(x)`, or `kei'_nu(x)` at an arbitrary order.

## Details

- Companion of `kelvinKei`; below `x = 1` an ascending series avoids the cancellation in the complex Bessel form.

## Examples

### Basic Examples

```ts
kelvinKeip(1); // => 0.3523699133361705
```

## See Also

[`kelvinKei`](kelvinKei.md).
