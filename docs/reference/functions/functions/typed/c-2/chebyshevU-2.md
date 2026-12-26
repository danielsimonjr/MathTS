# chebyshevU

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/orthogonal-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/orthogonal-polynomials.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
chebyshevU(args_0: number, args_1: number): number
chebyshevU(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
chebyshevU(args_0: number, args_1: string): string
chebyshevU(...args: unknown[]): string | number | number[] | Float64Array<ArrayBufferLike>
```

**See Also:** [`assocLegendreP`](../a-2/assocLegendreP.md) · [`bernstein`](../b-1/bernstein.md) · [`bernsteinMatrix`](../b-1/bernsteinMatrix.md) · [`chebyshevT`](chebyshevT.md) · [`hermiteH`](../h-2/hermiteH.md) · [`laguerreL`](../l-1/laguerreL.md) · [`legendre`](../l-2/legendre.md) · [`legendreP`](../l-2/legendreP.md)
<!-- END GENERATED -->

Evaluate the Chebyshev polynomial of the second kind `Uₙ(x)`.

## Details

- The sequence starts at `U₀(x) = 1` and `U₁(x) = 2x`. Each subsequent term is `2x` times the preceding term minus the term before that.

## Examples

### Basic Examples

```ts
chebyshevU(2, 0.5); // => 0
```

### Properties and Relations

At the endpoint `x = 1`, the value is `n + 1`.

```ts
chebyshevU(3, 1); // => 4
```

## See Also

[`ChebyshevU`](../c-1/ChebyshevU.md), [`eval_chebyu`](../e-1/eval_chebyu.md), and [`Ucheb`](../u-v/Ucheb.md).
