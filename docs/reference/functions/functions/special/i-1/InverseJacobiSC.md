# InverseJacobiSC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-inverse.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-inverse.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseJacobiSC(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex
```

**See Also:** [`InverseJacobiCD`](InverseJacobiCD.md) · [`InverseJacobiCN`](InverseJacobiCN.md) · [`InverseJacobiCS`](InverseJacobiCS.md) · [`InverseJacobiDC`](InverseJacobiDC.md) · [`InverseJacobiDN`](InverseJacobiDN.md) · [`InverseJacobiDS`](InverseJacobiDS.md) · [`InverseJacobiNC`](InverseJacobiNC.md) · [`InverseJacobiND`](InverseJacobiND.md)
<!-- END GENERATED -->

Inverse Jacobi elliptic function `sc^-1(v | m)`.

## Details

- The result solves `sn(u, m) / cn(u, m) = v`. The parameter is `m = k²`. Because the forward function is periodic, the inverse selects one branch and can return a complex value.

## Examples

### Basic Examples

```ts
InverseJacobiSC(0.5, 0.3); // => 0.4685566171679445
```

### Properties and Relations

Recover an argument on the principal branch.

```ts
InverseJacobiSC(jacobiSC(0.5, 0.3), 0.3); // => 0.5
```

## See Also

[`InverseJacobiSN`](InverseJacobiSN.md), [`jacobiSC`](../j/jacobiSC.md).
