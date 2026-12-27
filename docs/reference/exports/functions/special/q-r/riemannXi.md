# riemannXi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/barnes-siegel-xi.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/barnes-siegel-xi.ts)

**Surfaces:** functions export

**Usage**

```ts
riemannXi(s: number): number
riemannXi(s: Complex): Complex
riemannXi(s: number | Complex): number | Complex
```

**See Also:** [`logBarnesG`](../l/logBarnesG.md) · [`riemannSiegelTheta`](riemannSiegelTheta.md)
<!-- END GENERATED -->

Riemann xi function `xi(s) = s(s-1)/2 pi^(-s/2) Gamma(s/2) zeta(s)`.

## Details

- Entire, with the symmetry `xi(s) = xi(1-s)`, so the value at `2` is `pi/6` (Wolfram `RiemannXi`).

## Examples

### Basic Examples

```ts
riemannXi(2); // => 0.5235987755982987
```

## See Also

[`ZetaZero`](../y-z/ZetaZero.md).
