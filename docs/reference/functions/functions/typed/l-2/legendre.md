# legendre

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/orthogonal-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/orthogonal-polynomials.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
legendre(n: number, x: number, norm?: LegendreNorm): number[]
legendre(n: number, x: Float64Array | readonly number[], norm?: LegendreNorm): number[][]
legendre(n: number, x: number | Float64Array | readonly number[], norm: LegendreNorm = 'unnorm'): number[] | number[][]
```

**See Also:** [`assocLegendreP`](../a-2/assocLegendreP.md) · [`bernstein`](../b-1/bernstein.md) · [`bernsteinMatrix`](../b-1/bernsteinMatrix.md) · [`chebyshevT`](../c-2/chebyshevT.md) · [`chebyshevU`](../c-2/chebyshevU-2.md) · [`hermiteH`](../h-2/hermiteH.md) · [`laguerreL`](../l-1/laguerreL.md) · [`legendreP`](legendreP.md)
<!-- END GENERATED -->

Legendre polynomial family values `[P_n(x), dP_n/dx, P_n^2]` at a point.

## Details

- `n` — Degree.
- `x` — Point; the list carries the polynomial, its derivative, and `P_n(x)` scaled.

## Examples

### Basic Examples

```ts
legendre(2, 0.5); // => [-0.125, -1.299038105676658, 2.25]
```

## See Also

[`legendreP`](legendreP.md) is the single-value form.
