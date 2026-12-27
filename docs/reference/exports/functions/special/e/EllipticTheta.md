# EllipticTheta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/elliptic-extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/elliptic-extended.ts)

**Surfaces:** functions export

**Usage**

```ts
EllipticTheta(a: number, u: number, q: number): number
```

**See Also:** [`ArithmeticGeometricMean`](../a/ArithmeticGeometricMean.md) · [`InverseWeierstrassP`](../i-1/InverseWeierstrassP.md) · [`WeierstrassP`](../w/WeierstrassP.md) · [`agm`](../a/agm.md)
<!-- END GENERATED -->

Jacobi theta function `theta_j(u, q)` of the Wolfram convention.

## Details

- Four kinds, `1..4`, each a rapidly convergent `q`-series (DLMF chapter 20) plus Jacobi's imaginary transformation when `|q| > 0.5`. Real `u` gives a number, complex `u` a `Complex`.

## Examples

### Basic Examples

```ts
EllipticTheta(1, 0.5, 0.3); // => 0.5773940463248446
EllipticTheta(2, 0.5, 0.3); // => 1.3075255735032947
```

### Scope

```ts
EllipticTheta(3, 0.5, 0.3); // => 1.3174008270968038
EllipticTheta(4, 0.5, 0.3); // => 0.6691160041441827
```

## See Also

[`DedekindEta`](../d/DedekindEta.md), [`JacobiZeta`](../j/JacobiZeta.md).
