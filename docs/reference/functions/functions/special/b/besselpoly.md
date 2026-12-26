# besselpoly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-integrals-anger.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-integrals-anger.ts)

**Surfaces:** functions export

**Usage**

```ts
besselpoly(a: number, lmb: number, nu: number): number
besselpoly(a: number | Float64Array<ArrayBufferLike>, lmb: number | Float64Array<ArrayBufferLike>, nu: number | Float64Array<ArrayBufferLike>): Float64Array
besselpoly(a: RealUfuncArg, lmb: RealUfuncArg, nu: RealUfuncArg): number[]
```

**See Also:** [`AngerJ`](../a/AngerJ.md) · [`h1vp`](../h-1/h1vp.md)
<!-- END GENERATED -->

Weighted Bessel integral `integral_0^1 x^lmb J_nu(2 a x) dx`.

## Details

- This is `scipy.special.besselpoly(a, lmb, nu)`. The integral converges when `lmb + nu > -1` (for a negative integer `nu`, `lmb + |nu| > -1`); without it the result is `NaN`.
- Small upper limits use the power series of the moment; larger ones use Gauss-Legendre panels of the scaled integral, renormalised by `(2a)^-(lmb+1)`.
- `a < 0` extends by the same sign factor as `J_nu(-t)`; with a non-integer `nu` a negative `a` gives `NaN`. `a = 0` gives `1/(lmb+1)` for `nu = 0` and `0` otherwise.
- Accepts numbers, number arrays and `Float64Array`.

## Examples

### Basic Examples

```ts
besselpoly(1, 0, 0); // => 0.712885146598514
besselpoly(2, 1, 0); // => -0.016510832005887252
```

### Scope

```ts
besselpoly(0, 1, 0); // => 0.5
```

### Possible Issues

```ts
besselpoly(1, -2, 0); // => NaN
```

## See Also

[`besselJ`](../../typed/b-1/besselJ.md) evaluates the Bessel factor in the integrand.
