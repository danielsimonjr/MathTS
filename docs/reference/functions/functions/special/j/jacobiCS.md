# jacobiCS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-elliptic.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobiCS(u: number, m: number): number
```

**See Also:** [`JacobiAmplitude`](JacobiAmplitude.md) · [`jacobiAM`](jacobiAM.md) · [`jacobiCD`](jacobiCD.md) · [`jacobiCN`](jacobiCN.md) · [`jacobiDC`](jacobiDC.md) · [`jacobiDN`](jacobiDN.md) · [`jacobiDS`](jacobiDS.md) · [`jacobiNC`](jacobiNC.md)
<!-- END GENERATED -->

Jacobi elliptic function `cs(u, m) = cn(u, m) / sn(u, m)`.

## Details

- MATLAB `jacobiCS`. `+-Infinity` at the poles where `sn = 0`.

## Examples

```ts
jacobiCS(0.5, 0.3); // => 1.8565578489207306
```

## See Also

[`jacobiSN`](jacobiSN.md), [`jacobiCN`](jacobiCN.md).
