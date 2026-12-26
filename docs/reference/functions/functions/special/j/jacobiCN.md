# jacobiCN

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobiCN(u: number, m: number): number
```

**See Also:** [`JacobiAmplitude`](JacobiAmplitude.md) · [`jacobiAM`](jacobiAM.md) · [`jacobiCD`](jacobiCD.md) · [`jacobiCS`](jacobiCS.md) · [`jacobiDC`](jacobiDC.md) · [`jacobiDN`](jacobiDN.md) · [`jacobiDS`](jacobiDS.md) · [`jacobiNC`](jacobiNC.md)
<!-- END GENERATED -->

Jacobi elliptic function `cn(u, m)`, parameter convention `m = k^2`.

## Details

- The parameter is `m = k²` for modulus `k`. For real arguments the identity `cn² + sn² = 1` holds. At `m = 0`, the function reduces to `cos(u)`.

## Examples

### Basic Examples

```ts
jacobiCN(0.5, 0.3); // => 0.8804087364264624
```

## See Also

[`jacobiSN`](jacobiSN.md), [`jacobiDN`](jacobiDN.md).
