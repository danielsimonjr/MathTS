# jacobiDS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-elliptic.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobiDS(u: number, m: number): number
```

**See Also:** [`JacobiAmplitude`](JacobiAmplitude.md) · [`jacobiAM`](jacobiAM.md) · [`jacobiCD`](jacobiCD.md) · [`jacobiCN`](jacobiCN.md) · [`jacobiCS`](jacobiCS.md) · [`jacobiDC`](jacobiDC.md) · [`jacobiDN`](jacobiDN.md) · [`jacobiNC`](jacobiNC.md)
<!-- END GENERATED -->

Jacobi elliptic function `ds(u, m) = dn(u, m) / sn(u, m)`.

## Details

- MATLAB `jacobiDS`. `+-Infinity` at the poles where `sn = 0`.

## Examples

```ts
jacobiDS(0.5, 0.3); // => 2.0363710483085273
```

## See Also

[`jacobiDN`](jacobiDN.md), [`jacobiSN`](jacobiSN.md).
