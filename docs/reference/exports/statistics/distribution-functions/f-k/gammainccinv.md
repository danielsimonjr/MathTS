# gammainccinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/scipy-special-aliases.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/scipy-special-aliases.ts)

**Surfaces:** functions export

**Usage**

```ts
gammainccinv(a: number, y: number): number
```

**See Also:** [`bdtr`](../a-b/bdtr.md) · [`betaincinv`](../a-b/betaincinv.md) · [`chdtri`](../c-e/chdtri.md) · [`entr`](../c-e/entr.md) · [`gammaincinv`](gammaincinv.md) · [`gdtr`](gdtr.md) · [`gdtrix`](gdtrix.md) · [`klDiv`](klDiv.md)
<!-- END GENERATED -->

Inverse of the regularized upper incomplete gamma: solves `Q(a, x) = y` for `x` (`scipy.special.gammainccinv` parity).

## Details

- Equivalent to `gammaincinv(a, y, 'upper')`.
- A non-positive `a` or a probability outside `[0, 1]` gives NaN.

## Examples

### Basic Examples

```ts
gammainccinv(1, 0.05); // => 2.995732273553991
```

## See Also

[`gammaincinv`](gammaincinv.md).
