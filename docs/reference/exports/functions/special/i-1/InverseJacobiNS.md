# InverseJacobiNS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-inverse.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-inverse.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseJacobiNS(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex
```

**See Also:** [`InverseJacobiCD`](InverseJacobiCD.md) · [`InverseJacobiCN`](InverseJacobiCN.md) · [`InverseJacobiCS`](InverseJacobiCS.md) · [`InverseJacobiDC`](InverseJacobiDC.md) · [`InverseJacobiDN`](InverseJacobiDN.md) · [`InverseJacobiDS`](InverseJacobiDS.md) · [`InverseJacobiNC`](InverseJacobiNC.md) · [`InverseJacobiND`](InverseJacobiND.md)
<!-- END GENERATED -->

Inverse Jacobi elliptic function `ns^-1(v | m)`.

## Details

- Wolfram `InverseJacobiNS`; for `0 <= m <= 1` and `|v| >= 1` a real number, otherwise the principal complex inverse.

## Examples

### Basic Examples

```ts
InverseJacobiNS(0.5, 0.3).re; // => 1.2171923400403353
```

## See Also

[`InverseJacobiSN`](InverseJacobiSN.md), [`jacobiNS`](../j/jacobiNS.md).
