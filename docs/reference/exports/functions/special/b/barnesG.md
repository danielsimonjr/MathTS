# barnesG

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts)

**Surfaces:** functions export

**Usage**

```ts
barnesG(z: f64): f64
```

**See Also:** [`kelvin`](../k-1/kelvin.md) · [`kelvinBei`](../k-1/kelvinBei.md) · [`kelvinBeip`](../k-1/kelvinBeip.md) · [`kelvinBer`](../k-1/kelvinBer.md) · [`kelvinBerp`](../k-1/kelvinBerp.md) · [`kelvinKei`](../k-1/kelvinKei.md) · [`kelvinKeip`](../k-1/kelvinKeip.md) · [`kelvinKer`](../k-1/kelvinKer.md)
<!-- END GENERATED -->

Barnes G-function for positive real arguments.

## Details

- `G(z+1) = Gamma(z) G(z)`, so at an integer `n >= 2` the value is the product of the factorials `0! 1! ... (n-2)!`: `G(3) = 1` and `G(5) = 12`.
- Shifted to the large-`z` asymptotic expansion with the Bernoulli tail, and pinned through the Glaisher-Kinkelin constant.

## Examples

### Basic Examples

```ts
barnesG(3); // => 1
barnesG(5); // => 12.000000000000018
```

## See Also

[`logBarnesG`](../l/logBarnesG.md).
