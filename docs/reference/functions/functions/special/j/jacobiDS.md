# jacobiDS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobiDS(u: number, m: number): number
```

**See Also:** [`JacobiAmplitude`](JacobiAmplitude.md) · [`jacobiAM`](jacobiAM.md) · [`jacobiCD`](jacobiCD.md) · [`jacobiCN`](jacobiCN.md) · [`jacobiCS`](jacobiCS.md) · [`jacobiDC`](jacobiDC.md) · [`jacobiDN`](jacobiDN.md) · [`jacobiNC`](jacobiNC.md)
<!-- END GENERATED -->

Jacobi elliptic function `ds(u, m) = dn(u, m) / sn(u, m)`.

## Details

- The parameter is `m = k²` for modulus `k`. Zeros of `sn` produce poles. At `m = 0`, the numerator is one and the ratio reduces to `1 / sin(u)`.

## Examples

### Basic Examples

```ts
jacobiDS(0.5, 0.3); // => 2.0363710483085273
```

## See Also

[`jacobiDN`](jacobiDN.md), [`jacobiSN`](jacobiSN.md).
