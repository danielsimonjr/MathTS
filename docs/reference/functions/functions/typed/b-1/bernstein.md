# bernstein

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/orthogonal-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/orthogonal-polynomials.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bernstein(args_0: number, args_1: number, args_2: number): number
bernstein(args_0: number, args_1: number, args_2: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
bernstein(args_0: number, args_1: number, args_2: string): string
bernstein(...args: unknown[]): string | number | number[] | Float64Array<ArrayBufferLike>
```

**See Also:** [`assocLegendreP`](../a-2/assocLegendreP.md) · [`bernsteinMatrix`](bernsteinMatrix.md) · [`chebyshevT`](../c-2/chebyshevT.md) · [`chebyshevU`](../c-2/chebyshevU-2.md) · [`hermiteH`](../h-2/hermiteH.md) · [`laguerreL`](../l-1/laguerreL.md) · [`legendre`](../l-2/legendre.md) · [`legendreP`](../l-2/legendreP.md)
<!-- END GENERATED -->

Bernstein basis value `B_{i,n}(t)`.

## Details

- `n`, `i` — Degree and basis index.
- `t` — Parameter; values outside `[0, 1]` continue the polynomial.

## Examples

### Basic Examples

```ts
bernstein(2, 1, 0.5); // => 0.5
```

## See Also

[`bernsteinMatrix`](bernsteinMatrix.md) gathers all bases.
