# riemannSiegelTheta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/barnes-siegel-xi.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/barnes-siegel-xi.ts)

**Surfaces:** functions export

**Usage**

```ts
riemannSiegelTheta(t: number): number
riemannSiegelTheta(t: Complex): Complex
riemannSiegelTheta(t: number | Complex): number | Complex
```

**See Also:** [`logBarnesG`](../l/logBarnesG.md) · [`riemannXi`](riemannXi.md)
<!-- END GENERATED -->

Riemann-Siegel theta function.

## Details

- Wolfram `RiemannSiegelTheta`; the phase of the zeta functional equation. For real `t > 0` the expansion `t/2 ln(t/(2 pi)) - 1/8 - ...` runs; near 0 an odd Taylor series takes over, and for complex arguments the exact Lanczos-based log-gamma carries it.

## Examples

### Basic Examples

```ts
riemannSiegelTheta(1); // => -1.76754795281229
```

## See Also

[`ZetaZero`](../y-z/ZetaZero.md).
