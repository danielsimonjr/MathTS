# InverseJacobiCN

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-inverse.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-inverse.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseJacobiCN(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex
```

**See Also:** [`InverseJacobiCD`](InverseJacobiCD.md) · [`InverseJacobiCS`](InverseJacobiCS.md) · [`InverseJacobiDC`](InverseJacobiDC.md) · [`InverseJacobiDN`](InverseJacobiDN.md) · [`InverseJacobiDS`](InverseJacobiDS.md) · [`InverseJacobiNC`](InverseJacobiNC.md) · [`InverseJacobiND`](InverseJacobiND.md) · [`InverseJacobiNS`](InverseJacobiNS.md)
<!-- END GENERATED -->

Inverse Jacobi elliptic function `cn^-1(v | m)`.

## Details

- Wolfram `InverseJacobiCN`. For `0 <= m <= 1` and `-1 <= v <= 1` a number in `[0, 2K(m)]`; otherwise the principal complex inverse.

## Examples

### Basic Examples

```ts
InverseJacobiCN(0.5, 0.3); // => 1.0991352230920433
```

## See Also

[`InverseJacobiSN`](InverseJacobiSN.md), [`jacobiCN`](../j/jacobiCN.md).
