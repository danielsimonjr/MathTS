# chebyshevT

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/orthogonal-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/orthogonal-polynomials.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (`chebyshev_t_ptr`). Availability depends on the input and runtime policy.

**Usage**

```ts
chebyshevT(args_0: number, args_1: number): number
chebyshevT(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
chebyshevT(args_0: number, args_1: string): string
chebyshevT(...args: unknown[]): string | number | number[] | Float64Array<ArrayBufferLike>
```

**See Also:** [`assocLegendreP`](../a-2/assocLegendreP.md) · [`bernstein`](../b-1/bernstein.md) · [`bernsteinMatrix`](../b-1/bernsteinMatrix.md) · [`chebyshevU`](chebyshevU-2.md) · [`hermiteH`](../h-2/hermiteH.md) · [`laguerreL`](../l-1/laguerreL.md) · [`legendre`](../l-2/legendre.md) · [`legendreP`](../l-2/legendreP.md)
<!-- END GENERATED -->

Chebyshev polynomial of the first kind `T_n(x)`.

## Details

- `n` — Degree (arrays of degrees and points supported).
- `x` — Evaluation point.

## Examples

### Basic Examples

```ts
chebyshevT(2, 0.5); // => -0.5
```

## See Also

[`chebyshevU`](../c-1/ChebyshevU.md) is the second kind, [`ChebyshevU`](../c-1/ChebyshevU.md) the alias family.
