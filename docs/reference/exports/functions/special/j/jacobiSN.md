# jacobiSN

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/special/integrals-and-elliptic/jacobi-elliptic.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobiSN(u: number, m: number): number
```

**See Also:** [`JacobiAmplitude`](JacobiAmplitude.md) · [`jacobiAM`](jacobiAM.md) · [`jacobiCD`](jacobiCD.md) · [`jacobiCN`](jacobiCN.md) · [`jacobiCS`](jacobiCS.md) · [`jacobiDC`](jacobiDC.md) · [`jacobiDN`](jacobiDN.md) · [`jacobiDS`](jacobiDS.md)
<!-- END GENERATED -->

Jacobi elliptic function `sn(u, m)`, parameter convention `m = k^2`.

## Details

- Matches `scipy.special.ellipj` and MATLAB's parameter convention: `m` is the square of the modulus, any real number. `sn(a + 4K i-periodic)`; values come from the descending Landen transform from the elementary trigonometric seed.

## Examples

### Basic Examples

```ts
jacobiSN(0.5, 0.3); // => 0.4742156227118206
```

## See Also

[`jacobiCN`](jacobiCN.md), [`JacobiAmplitude`](JacobiAmplitude.md).
