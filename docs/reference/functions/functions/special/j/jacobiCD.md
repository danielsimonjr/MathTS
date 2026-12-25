# jacobiCD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-elliptic.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobiCD(u: number, m: number): number
```

**See Also:** [`JacobiAmplitude`](JacobiAmplitude.md) · [`jacobiAM`](jacobiAM.md) · [`jacobiCN`](jacobiCN.md) · [`jacobiCS`](jacobiCS.md) · [`jacobiDC`](jacobiDC.md) · [`jacobiDN`](jacobiDN.md) · [`jacobiDS`](jacobiDS.md) · [`jacobiNC`](jacobiNC.md)
<!-- END GENERATED -->

Jacobi elliptic function `cd(u, m) = cn(u, m) / dn(u, m)`.

## Details

- MATLAB `jacobiCD(m)`-convention: any real parameter `m`.

## Examples

```ts
jacobiCD(0.5, 0.3); // => 0.9116991966974018
```

## See Also

[`jacobiCN`](jacobiCN.md), [`jacobiDN`](jacobiDN.md).
