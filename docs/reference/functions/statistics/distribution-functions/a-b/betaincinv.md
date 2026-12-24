# betaincinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/scipy-special-aliases.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/scipy-special-aliases.ts)

**Surfaces:** functions export

**Usage**

```ts
betaincinv(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>, args_2: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
betaincinv(args_0: number, args_1: number, args_2: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
betaincinv(args_0: number, args_1: number, args_2: number): number
betaincinv(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`bdtr`](bdtr.md) · [`chdtri`](../c-e/chdtri.md) · [`entr`](../c-e/entr.md) · [`gammainccinv`](../f-k/gammainccinv.md) · [`gammaincinv`](../f-k/gammaincinv.md) · [`gdtr`](../f-k/gdtr.md) · [`gdtrix`](../f-k/gdtrix.md) · [`klDiv`](../f-k/klDiv.md)
<!-- END GENERATED -->

Inverse of the regularized incomplete beta function: solves `I_x(a, b) = y` for `x` (`scipy.special.betaincinv` parity).

## Details

- Guarded closed forms at `a = 1` and `b = 1`, reflection at `y > 0.5`, and a bracketed Newton-bisection loop to about one ulp.
- Works on scalars, a `Float64Array` against fixed `a` and `b`, and three element-wise `Float64Array`s.
- A parameter `a` or `b` that is not positive gives NaN.

## Examples

### Basic Examples

```ts
betaincinv(2, 3, 0.6875000000000008); // => 0.5
```

## See Also

[`betaCDF`](betaCDF.md) evaluates `I_x(a, b)` directly.
