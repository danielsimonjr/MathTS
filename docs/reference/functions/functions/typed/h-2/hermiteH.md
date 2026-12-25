# hermiteH

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/orthogonal-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/orthogonal-polynomials.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
hermiteH(args_0: number, args_1: number): number
hermiteH(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
hermiteH(args_0: number, args_1: string): string
hermiteH(...args: unknown[]): string | number | number[] | Float64Array<ArrayBufferLike>
```

**See Also:** [`assocLegendreP`](../a-2/assocLegendreP.md) · [`bernstein`](../b-1/bernstein.md) · [`bernsteinMatrix`](../b-1/bernsteinMatrix.md) · [`chebyshevT`](../c-2/chebyshevT.md) · [`chebyshevU`](../c-2/chebyshevU-2.md) · [`laguerreL`](../l-1/laguerreL.md) · [`legendre`](../l-2/legendre.md) · [`legendreP`](../l-2/legendreP.md)
<!-- END GENERATED -->

Physicists' Hermite polynomial `H_n(x)`.

## Details

- `n`, `x` — Degree and point.

## Examples

### Basic Examples

```ts
hermiteH(2, 0.5); // => -1
```

## See Also

[[`hermval`](hermval.md)](hermval.md) evaluates series in the same basis.
