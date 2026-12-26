# ellipHarm2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/ellipsoidal-harmonics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/ellipsoidal-harmonics.ts)

**Surfaces:** functions export

**Usage**

```ts
ellipHarm2(h2: number, k2: number, n: number, p: number, s: number): number
```

**See Also:** [`ellipHarm`](ellipHarm.md) · [`ellipNormal`](ellipNormal.md)
<!-- END GENERATED -->

Ellipsoidal harmonic function of the second kind `F^p_n(s)`.

## Details

- `scipy.special.ellip_harm_2(h2, k2, n, p, s)`: `(2n+1) E(s) integral_0^(1/s) dt / (E(1/t)^2 sqrt((1 - k^2 t^2)(1 - h^2 t^2)))`.

## Examples

### Basic Examples

```ts
ellipHarm2(5, 8, 2, 1, 10); // => 0.0010805685338243058
```

## See Also

[`ellipHarm`](ellipHarm.md).
