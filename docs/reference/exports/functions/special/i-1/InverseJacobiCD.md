# InverseJacobiCD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-inverse.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-inverse.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseJacobiCD(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex
```

**See Also:** [`InverseJacobiCN`](InverseJacobiCN.md) · [`InverseJacobiCS`](InverseJacobiCS.md) · [`InverseJacobiDC`](InverseJacobiDC.md) · [`InverseJacobiDN`](InverseJacobiDN.md) · [`InverseJacobiDS`](InverseJacobiDS.md) · [`InverseJacobiNC`](InverseJacobiNC.md) · [`InverseJacobiND`](InverseJacobiND.md) · [`InverseJacobiNS`](InverseJacobiNS.md)
<!-- END GENERATED -->

Inverse Jacobi elliptic function `cd^-1(v | m)`.

## Details

- Wolfram `InverseJacobiCD`. Same Carlson-integral scheme as the three principal inverses, composed with the ratio.

## Examples

### Basic Examples

```ts
InverseJacobiCD(0.5, 0.3); // => 1.1832525486389238
```

## See Also

[`InverseJacobiSN`](InverseJacobiSN.md), [`jacobiCD`](../j/jacobiCD.md).
