# InverseJacobiSN

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-inverse.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-inverse.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseJacobiSN(v: ScalarOrComplex, m: ScalarOrComplex): number | Complex
```

**See Also:** [`InverseJacobiCD`](InverseJacobiCD.md) · [`InverseJacobiCN`](InverseJacobiCN.md) · [`InverseJacobiCS`](InverseJacobiCS.md) · [`InverseJacobiDC`](InverseJacobiDC.md) · [`InverseJacobiDN`](InverseJacobiDN.md) · [`InverseJacobiDS`](InverseJacobiDS.md) · [`InverseJacobiNC`](InverseJacobiNC.md) · [`InverseJacobiND`](InverseJacobiND.md)
<!-- END GENERATED -->

Inverse Jacobi elliptic function `sn^-1(v | m)`: the `u` with `sn(u | m) = v`.

## Details

- Wolfram `InverseJacobiSN`, parameter `m = k^2`. For `0 <= m <= 1` and real `v` in the range of the function the value is a real number; elsewhere the principal complex inverse.
- Each inverse reduces to one Carlson integral: with `s^2 = sn^2(u)` in terms of `v`, `u = s RF(1 - s^2, 1 - m s^2, 1)`, and the homogeneity of `RF` removes the divisions.

## Examples

### Basic Examples

```ts
InverseJacobiSN(0.5, 0.3); // => 0.5306368995398674
```

### Scope

```ts
InverseJacobiSN(0.5, 2); // => 0.5840828416771517
```

## See Also

[`InverseJacobiCN`](InverseJacobiCN.md), [`jacobiSN`](../j/jacobiSN.md).
