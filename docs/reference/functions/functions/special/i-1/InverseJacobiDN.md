# InverseJacobiDN

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-inverse.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-inverse.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseJacobiDN(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex
```

**See Also:** [`InverseJacobiCD`](InverseJacobiCD.md) · [`InverseJacobiCN`](InverseJacobiCN.md) · [`InverseJacobiCS`](InverseJacobiCS.md) · [`InverseJacobiDC`](InverseJacobiDC.md) · [`InverseJacobiDS`](InverseJacobiDS.md) · [`InverseJacobiNC`](InverseJacobiNC.md) · [`InverseJacobiND`](InverseJacobiND.md) · [`InverseJacobiNS`](InverseJacobiNS.md)
<!-- END GENERATED -->

Inverse Jacobi elliptic function `dn^-1(v | m)`.

## Details

- Wolfram `InverseJacobiDN`. For `0 <= m <= 1` and `sqrt(1-m) <= v <= 1` a number in `[0, K(m)]`; otherwise the principal complex inverse.

## Examples

### Basic Examples

```ts
InverseJacobiDN(0.5, 0.3).re; // => 1.7138894481787907
```

## See Also

[`InverseJacobiSN`](InverseJacobiSN.md), [`jacobiDN`](../j/jacobiDN.md).
