# gammaincinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/scipy-special-aliases.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/scipy-special-aliases.ts)

**Surfaces:** functions export

**Usage**

```ts
gammaincinv(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
gammaincinv(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
gammaincinv(args_0: number, args_1: number): number
gammaincinv(args_0: number, args_1: number, args_2: string): number
gammaincinv(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`bdtr`](../a-b/bdtr.md) · [`betaincinv`](../a-b/betaincinv.md) · [`chdtri`](../c-e/chdtri.md) · [`entr`](../c-e/entr.md) · [`gammainccinv`](gammainccinv.md) · [`gdtr`](gdtr.md) · [`gdtrix`](gdtrix.md) · [`klDiv`](klDiv.md)
<!-- END GENERATED -->

Inverse of the regularized lower incomplete gamma: solves `P(a, x) = y` for `x` (`scipy.special.gammaincinv` parity).

## Details

- The third optional argument selects the tail: `'lower'` (default) or `'upper'`, solving `Q(a, x) = y` for the upper tail.
- A non-positive `a` or a probability outside `[0, 1]` gives NaN.

## Examples

### Basic Examples

```ts
gammaincinv(2, 0.5939941502901617); // => 2
```

## See Also

[`gammainccinv`](gammainccinv.md) and [`gammaCDF`](gammaCDF.md).
