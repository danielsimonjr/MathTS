# vander

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/linalg-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/linalg-extra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
vander(x: Vec, n?: number | VanderOptions, increasing?: boolean): number[][]
vander(x: VectorMatrix, n?: number | VanderOptions, increasing?: boolean): OutputMatrix
```

**See Also:** [`circulant`](../c-1/circulant.md) · [`companion`](../c-1/companion.md) · [`generalizedEig`](../g-h/generalizedEig.md) · [`logdet`](../l-1/logdet.md) · [`qz`](../q/qz.md)
<!-- END GENERATED -->

Build a Vandermonde matrix from a vector of sample points.

## Details

- Each row contains powers of one sample point. With `N` columns the exponents run from `N − 1` down to zero by default. Set `increasing: true` to place the constant term first.

## Examples

### Basic Examples

```ts
vander([1, 2, 3]); // => [[1, 1, 1], [4, 2, 1], [9, 3, 1]]
```

## See Also

[`companion`](../c-1/companion.md) and [`circulant`](../c-1/circulant.md) are the other structured matrices of the module.
