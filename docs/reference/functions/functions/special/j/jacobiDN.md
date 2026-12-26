# jacobiDN

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobiDN(u: number, m: number): number
```

**See Also:** [`JacobiAmplitude`](JacobiAmplitude.md) · [`jacobiAM`](jacobiAM.md) · [`jacobiCD`](jacobiCD.md) · [`jacobiCN`](jacobiCN.md) · [`jacobiCS`](jacobiCS.md) · [`jacobiDC`](jacobiDC.md) · [`jacobiDS`](jacobiDS.md) · [`jacobiNC`](jacobiNC.md)
<!-- END GENERATED -->

Jacobi elliptic function `dn(u, m)`, parameter convention `m = k^2`.

## Details

- `dn^2 = 1 - m sn^2`; any real `m`. At `m = 0` the function is the constant 1.

## Examples

### Basic Examples

```ts
jacobiDN(0.5, 0.3); // => 0.9656789647459513
```

## See Also

[`jacobiSN`](jacobiSN.md), [`jacobiCN`](jacobiCN.md).
