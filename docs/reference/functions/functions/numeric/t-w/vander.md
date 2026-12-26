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

Vandermonde matrix of a sample vector.

## Details

- `vander(v, N?)` returns the `length(v) x N` matrix whose rows are the powers of each sample highest-first by default (NumPy `np.vander` convention; `opts.increasing` flips it).

## Examples

### Basic Examples

```ts
vander([1, 2, 3]); // => [[1, 1, 1], [4, 2, 1], [9, 3, 1]]
```

## See Also

[`companion`](../c-1/companion.md) and [`circulant`](../c-1/circulant.md) are the other structured matrices of the module.

Vandermonde matrix of a sample vector.

## Details

- `vander(v, N?)` returns the `length(v) x N` matrix whose rows are the powers of each sample, highest power first (NumPy `np.vander` convention, `opts.increasing` flips it).

## Examples

### Basic Examples

```ts
vander([1, 2, 3]); // => [[1, 1, 1], [4, 2, 1], [9, 3, 1]]
```

## See Also

[`companion`](../c-1/companion.md) and [`circulant`](../c-1/circulant.md) are the other structured matrices of the module.
