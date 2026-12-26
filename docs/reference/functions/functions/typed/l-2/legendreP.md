# legendreP

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/orthogonal-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/orthogonal-polynomials.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (`legendre_p_ptr`). Availability depends on the input and runtime policy.

**Usage**

```ts
legendreP(args_0: number, args_1: number): number
legendreP(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
legendreP(args_0: number, args_1: string): string
legendreP(args_0: number, args_1: number, args_2: number): number
legendreP(args_0: number, args_1: number, args_2: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
legendreP(args_0: number, args_1: number, args_2: string): string
legendreP(...args: unknown[]): string | number | number[] | Float64Array<ArrayBufferLike>
```

**See Also:** [`assocLegendreP`](../a-2/assocLegendreP.md) · [`bernstein`](../b-1/bernstein.md) · [`bernsteinMatrix`](../b-1/bernsteinMatrix.md) · [`chebyshevT`](../c-2/chebyshevT.md) · [`chebyshevU`](../c-2/chebyshevU-2.md) · [`hermiteH`](../h-2/hermiteH.md) · [`laguerreL`](../l-1/laguerreL.md) · [`legendre`](legendre.md)
<!-- END GENERATED -->

Legendre polynomial `P_n(x)`.

## Details

- `n`, `x` — Degree and point.

## Examples

### Basic Examples

```ts
legendreP(2, 0.5); // => -0.125
```

## See Also

[`legendre`](legendre.md) returns the list form.
