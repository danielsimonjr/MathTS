# ellipNormal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/ellipsoidal-harmonics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/ellipsoidal-harmonics.ts)

**Surfaces:** functions export

**Usage**

```ts
ellipNormal(h2: number, k2: number, n: number, p: number): number
```

**See Also:** [`ellipHarm`](ellipHarm.md) · [`ellipHarm2`](ellipHarm2.md)
<!-- END GENERATED -->

Normalisation constant of the ellipsoidal harmonic `E^p_n`.

## Details

- `scipy.special.ellip_normal(h2, k2, n, p)`: the integral of the square of `E` over the ellipsoid.

## Examples

### Basic Examples

```ts
ellipNormal(5, 8, 2, 1); // => 347.51444661931555
```

## See Also

[`ellipHarm`](ellipHarm.md).
