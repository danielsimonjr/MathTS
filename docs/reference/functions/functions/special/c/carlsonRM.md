# carlsonRM

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/carlson-complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/carlson-complex.ts)

**Surfaces:** functions export

**Usage**

```ts
carlsonRM(x: number, y: number, rho: number): number
carlsonRM(x: number | Complex, y: number | Complex, rho: number | Complex): number | Complex
carlsonRM(x: number | Complex, y: number | Complex, rho: number | Complex): number | Complex
```

**See Also:** [`carlsonRE`](carlsonRE.md) · [`carlsonRG`](carlsonRG.md) · [`carlsonRK`](carlsonRK.md) · [`elliprg`](../e/elliprg.md)
<!-- END GENERATED -->

Complete elliptic integral of the third kind in Carlson's form, `RM(x, y, rho) = 4/(3 pi) RJ(x, y, 0, rho)`.

## Details

- Mathematica `CarlsonRM`, with `RM(x, x, x) = x^(-3/2)`. For real `x, y > 0` and `rho < 0` the result is the Cauchy principal value (DLMF 19.20.14).

## Examples

### Basic Examples

```ts
carlsonRM(1, 1, 1); // => 1
```

## See Also

[`carlsonRK`](carlsonRK.md), [`carlsonRE`](carlsonRE.md).
