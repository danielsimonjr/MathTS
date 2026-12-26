# jacobiSD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobiSD(u: number, m: number): number
```

**See Also:** [`JacobiAmplitude`](JacobiAmplitude.md) · [`jacobiAM`](jacobiAM.md) · [`jacobiCD`](jacobiCD.md) · [`jacobiCN`](jacobiCN.md) · [`jacobiCS`](jacobiCS.md) · [`jacobiDC`](jacobiDC.md) · [`jacobiDN`](jacobiDN.md) · [`jacobiDS`](jacobiDS.md)
<!-- END GENERATED -->

Jacobi elliptic function `sd(u, m) = sn(u, m) / dn(u, m)`.

## Details

- The parameter is `m = k²` for modulus `k`. The function is odd in `u`. It reduces to `sin(u)` at `m = 0` and to `sinh(u)` at `m = 1`.

## Examples

### Basic Examples

```ts
jacobiSD(0.5, 0.3); // => 0.4910696411789152
```

## See Also

[`jacobiSN`](jacobiSN.md), [`jacobiDN`](jacobiDN.md).
