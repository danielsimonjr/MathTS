# InverseJacobiCS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-inverse.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-inverse.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseJacobiCS(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex
```

**See Also:** [`InverseJacobiCD`](InverseJacobiCD.md) · [`InverseJacobiCN`](InverseJacobiCN.md) · [`InverseJacobiDC`](InverseJacobiDC.md) · [`InverseJacobiDN`](InverseJacobiDN.md) · [`InverseJacobiDS`](InverseJacobiDS.md) · [`InverseJacobiNC`](InverseJacobiNC.md) · [`InverseJacobiND`](InverseJacobiND.md) · [`InverseJacobiNS`](InverseJacobiNS.md)
<!-- END GENERATED -->

Inverse Jacobi elliptic function `cs^-1(v | m)`.

## Details

- Wolfram `InverseJacobiCS`.

## Examples

```ts
InverseJacobiCS(0.5, 0.3); // => 1.1675723297817957
```

## See Also

[`InverseJacobiSN`](InverseJacobiSN.md), [`jacobiCS`](../j/jacobiCS.md).
