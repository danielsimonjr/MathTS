# InverseJacobiND

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-inverse.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-inverse.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseJacobiND(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex
```

**See Also:** [`InverseJacobiCD`](InverseJacobiCD.md) · [`InverseJacobiCN`](InverseJacobiCN.md) · [`InverseJacobiCS`](InverseJacobiCS.md) · [`InverseJacobiDC`](InverseJacobiDC.md) · [`InverseJacobiDN`](InverseJacobiDN.md) · [`InverseJacobiDS`](InverseJacobiDS.md) · [`InverseJacobiNC`](InverseJacobiNC.md) · [`InverseJacobiNS`](InverseJacobiNS.md)
<!-- END GENERATED -->

Inverse Jacobi elliptic function `nd^-1(v | m)`.

## Details

- The result solves `1 / dn(u, m) = v`. The parameter is `m = k²`. Because the forward function is periodic, the inverse selects one branch and can return a complex value.

## Examples

### Basic Examples

```ts
InverseJacobiND(0.5, 0.3).re; // => 0
```

### Properties and Relations

Recover an argument on the principal branch.

```ts
InverseJacobiND(jacobiND(0.5, 0.3), 0.3); // => 0.5
```

## See Also

[`InverseJacobiSN`](InverseJacobiSN.md), [`jacobiND`](../j/jacobiND.md).
