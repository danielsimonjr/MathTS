# DiscreteHadamardTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms/orthogonal-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms/orthogonal-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
DiscreteHadamardTransform(data: readonly number[] | Float64Array, options?: HadamardTransformOptions): number[]
DiscreteHadamardTransform(data: ReadonlyArray<readonly number[]>, options?: HadamardTransformOptions): number[][]
DiscreteHadamardTransform(data: unknown, options: HadamardTransformOptions = {}): number[] | number[][]
```

**See Also:** [`FourierDCTMatrix`](../f-1/FourierDCTMatrix.md) · [`FourierDSTMatrix`](../f-1/FourierDSTMatrix.md)
<!-- END GENERATED -->

Orthonormal discrete Hadamard (Walsh) transform.

## Details

- `DiscreteHadamardTransform(data, options?)` applies the Hadamard transform, which is its own inverse; a length that is not a power of 2 gets zeros at the end.
- A vector gives a vector; a matrix transforms along its last axis.

## Examples

### Basic Examples

```ts
DiscreteHadamardTransform([1, 2, 3, 4]); // => [5, -2, 0, -1]
```

## See Also

[`Walsh`](../w-y/walsh.md) is the Mathcad form of the same basis.
