# FourierDCTMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/transforms/orthogonal-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/transforms/orthogonal-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
FourierDCTMatrix(n: number, type?: TrigTransformType): number[][]
```

**See Also:** [`DiscreteHadamardTransform`](../d-1/DiscreteHadamardTransform.md) · [`FourierDSTMatrix`](FourierDSTMatrix.md)
<!-- END GENERATED -->

Discrete cosine transform matrix.

## Details

- `FourierDCTMatrix(n, type?)` builds the `n x n` matrix whose product with a column vector is the DCT with the scale factors of the Wolfram `FourierDCT`.
- Types 1 and 4 are their own inverse, and types 2 and 3 are inverse to each other.

## Examples

### Basic Examples

```ts
FourierDCTMatrix(2); // => [[0.7071067811865475, 0.7071067811865475], [0.5, -0.5]]
```

## See Also

[`FourierDSTMatrix`](FourierDSTMatrix.md) is the sine version, and [`dct`](../../typed/d-1/dct.md) applies the transform.
