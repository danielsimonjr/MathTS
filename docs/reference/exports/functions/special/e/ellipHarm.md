# ellipHarm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/ellipsoidal-harmonics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/ellipsoidal-harmonics.ts)

**Surfaces:** functions export

**Usage**

```ts
ellipHarm(h2: number, k2: number, n: number, p: number, s: number, signm = 1, signn = 1): number
```

**See Also:** [`ellipHarm2`](ellipHarm2.md) · [`ellipNormal`](ellipNormal.md)
<!-- END GENERATED -->

Ellipsoidal harmonic function (Lame function of the ellipsoid) of the first kind.

## Details

- `scipy.special.ellip_harm(h2, k2, n, p, s, signm, signn)`: the polynomial-times-prefactor solution of `(s^2 - h^2)(s^2 - k^2) E'' + s(2 s^2 - h^2 - k^2) E' + (a - n(n+1) s^2) E = 0` normalised to 1 at `s = k`.

## Examples

### Basic Examples

```ts
ellipHarm(5, 8, 2, 1, 10); // => 93.33333333333334
```

### Scope

```ts
ellipNormal(5, 8, 2, 1); // => 347.51444661931555
```

## See Also

[`ellipHarm2`](ellipHarm2.md), [`ellipNormal`](ellipNormal.md).
