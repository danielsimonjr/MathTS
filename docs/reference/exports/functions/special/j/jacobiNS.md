# jacobiNS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobiNS(u: number, m: number): number
```

**See Also:** [`JacobiAmplitude`](JacobiAmplitude.md) · [`jacobiAM`](jacobiAM.md) · [`jacobiCD`](jacobiCD.md) · [`jacobiCN`](jacobiCN.md) · [`jacobiCS`](jacobiCS.md) · [`jacobiDC`](jacobiDC.md) · [`jacobiDN`](jacobiDN.md) · [`jacobiDS`](jacobiDS.md)
<!-- END GENERATED -->

Jacobi elliptic function `ns(u, m) = 1 / sn(u, m)`.

## Details

- The parameter is `m = k²` for modulus `k`. Poles occur at the zeros of `sn`, including `u = 0`. At `m = 0` the result is `1 / sin(u)`.

## Examples

### Basic Examples

```ts
jacobiNS(0.5, 0.3); // => 2.108745372582752
```

## See Also

[`jacobiSN`](jacobiSN.md).
