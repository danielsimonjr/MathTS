# h1vp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-integrals-anger.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-integrals-anger.ts)

**Surfaces:** functions export

**Usage**

```ts
h1vp(nu: number, z: number | Complex, n = 1): Complex
```

**See Also:** [`AngerJ`](../a/AngerJ.md) · [`besselpoly`](../b/besselpoly.md)
<!-- END GENERATED -->

`n`-th derivative of the Hankel function `H1_nu` with respect to `z`.

## Details

- Computes the DLMF 10.6.7 sum `2^-n sum_k (-1)^k binom(n, k) H1_{nu - n + 2k}(z)`, so it needs only Hankel values of shifted orders.
- `n = 0` gives `H1_nu(z)` itself; `n` must be a non-negative integer or the call throws. The default is `n = 1`, the SciPy `h1vp(v, z)` behaviour.
- The result is a `Complex` even for real arguments, because `H1` is complex off the positive real axis.

## Examples

### Basic Examples

```ts
h1vp(0, 1).re; // => -0.44005058574493366
h1vp(0, 1).im; // => 0.7812128213002882
h1vp(0, 1, 0).re; // => 0.7651976865579665
```

### Scope

```ts
h1vp(1, 1).re; // => 0.3251471008130329
h1vp(1, 1).im; // => 0.8694697855159652
```

## See Also

[`h2vp`](h2vp.md).
