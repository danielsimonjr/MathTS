# laguerreL

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/orthogonal-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/orthogonal-polynomials.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
laguerreL(args_0: number, args_1: number): number
laguerreL(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
laguerreL(args_0: number, args_1: string): string
laguerreL(args_0: number, args_1: number, args_2: number): number
laguerreL(args_0: number, args_1: number, args_2: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
laguerreL(args_0: number, args_1: number, args_2: string): string
laguerreL(...args: unknown[]): string | number | number[] | Float64Array<ArrayBufferLike>
```

**See Also:** [`assocLegendreP`](../a-2/assocLegendreP.md) · [`bernstein`](../b-1/bernstein.md) · [`bernsteinMatrix`](../b-1/bernsteinMatrix.md) · [`chebyshevT`](../c-2/chebyshevT.md) · [`chebyshevU`](../c-2/chebyshevU-2.md) · [`hermiteH`](../h-2/hermiteH.md) · [`legendre`](../l-2/legendre.md) · [`legendreP`](../l-2/legendreP.md)
<!-- END GENERATED -->

Generalized Laguerre polynomial `L_n^(alpha)(x)` with `alpha = 0`.

## Details

- `n`, `x` — Degree and point; an `alpha` third argument generalizes.

## Examples

### Basic Examples

```ts
laguerreL(2, 0.5); // => 0.125
```

## See Also

[[`lagval`](lagval.md)](lagval.md) evaluates series.
