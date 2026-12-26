# jacobiSC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobiSC(u: number, m: number): number
```

**See Also:** [`JacobiAmplitude`](JacobiAmplitude.md) · [`jacobiAM`](jacobiAM.md) · [`jacobiCD`](jacobiCD.md) · [`jacobiCN`](jacobiCN.md) · [`jacobiCS`](jacobiCS.md) · [`jacobiDC`](jacobiDC.md) · [`jacobiDN`](jacobiDN.md) · [`jacobiDS`](jacobiDS.md)
<!-- END GENERATED -->

Jacobi elliptic function `sc(u, m) = sn(u, m) / cn(u, m)`.

## Details

- The parameter is `m = k²` for modulus `k`. Zeros of `cn` produce poles. The limiting functions are `tan(u)` at `m = 0` and `sinh(u)` at `m = 1`.

## Examples

### Basic Examples

```ts
jacobiSC(0.5, 0.3); // => 0.5386312096772682
```

## See Also

[`jacobiSN`](jacobiSN.md), [`jacobiCN`](jacobiCN.md).
