# jacobiNC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobiNC(u: number, m: number): number
```

**See Also:** [`JacobiAmplitude`](JacobiAmplitude.md) · [`jacobiAM`](jacobiAM.md) · [`jacobiCD`](jacobiCD.md) · [`jacobiCN`](jacobiCN.md) · [`jacobiCS`](jacobiCS.md) · [`jacobiDC`](jacobiDC.md) · [`jacobiDN`](jacobiDN.md) · [`jacobiDS`](jacobiDS.md)
<!-- END GENERATED -->

Jacobi elliptic function `nc(u, m) = 1 / cn(u, m)`.

## Details

- The parameter is `m = k²` for modulus `k`. Poles occur at the zeros of `cn`. At `m = 0` this reciprocal equals `1 / cos(u)`.

## Examples

### Basic Examples

```ts
jacobiNC(0.5, 0.3); // => 1.1358360709355895
```

## See Also

[`jacobiCN`](jacobiCN.md).
