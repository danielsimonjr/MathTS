# logBarnesG

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/barnes-siegel-xi.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/barnes-siegel-xi.ts)

**Surfaces:** functions export

**Usage**

```ts
logBarnesG(z: number | Complex): number | Complex
```

**See Also:** [`riemannSiegelTheta`](../q-r/riemannSiegelTheta.md) · [`riemannXi`](../q-r/riemannXi.md)
<!-- END GENERATED -->

Logarithm of the Barnes G-function.

## Details

- Wolfram `LogBarnesG`: analytic in the plane cut along the negative real axis, with `G(z+1) = Gamma(z) G(z)` and `G(1) = 1`. Positive `z` gives a number; a complex `z` a `Complex`.
- At the nonpositive integers `G` is `0`, so the logarithm is `-Infinity` there.
- Large `|z|` runs an asymptotic series; off the half-plane the argument is shifted to it by the recurrence `ln G(w) = ln G(w+1) - ln Gamma(w)`.

## Examples

### Basic Examples

```ts
logBarnesG(2); // => 0
logBarnesG(5); // => 2.4849066497880004
```

### Possible Issues

```ts
logBarnesG(0); // => -Infinity
```

## See Also

[`logWrightBessel`](logWrightBessel.md), [`riemannSiegelTheta`](../q-r/riemannSiegelTheta.md).
