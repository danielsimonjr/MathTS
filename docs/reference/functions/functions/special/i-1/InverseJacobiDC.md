# InverseJacobiDC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-inverse.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-inverse.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseJacobiDC(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex
```

**See Also:** [`InverseJacobiCD`](InverseJacobiCD.md) · [`InverseJacobiCN`](InverseJacobiCN.md) · [`InverseJacobiCS`](InverseJacobiCS.md) · [`InverseJacobiDN`](InverseJacobiDN.md) · [`InverseJacobiDS`](InverseJacobiDS.md) · [`InverseJacobiNC`](InverseJacobiNC.md) · [`InverseJacobiND`](InverseJacobiND.md) · [`InverseJacobiNS`](InverseJacobiNS.md)
<!-- END GENERATED -->

Inverse Jacobi elliptic function `dc^-1(v | m)`.

## Details

- Wolfram `InverseJacobiDC`.

## Examples

```ts
InverseJacobiDC(0.5, 0.3).re; // => 0.49669710813845547
```

## See Also

[`InverseJacobiSN`](InverseJacobiSN.md), [`jacobiDC`](../j/jacobiDC.md).
