# gpuScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/fast-paths/gpu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/fast-paths/gpu.ts)

**Surfaces:** functions export

**Optional dispatch:** WebGPU (f32). Availability depends on the input and runtime policy.

**Usage**

```ts
function gpuScale(a: DenseMatrix, scalar: number): Promise<DenseMatrix>;
```

**See Also:** [`gpuAdd`](gpuAdd.md) · [`gpuMatmul`](gpuMatmul.md) · [`gpuTranspose`](gpuTranspose.md)
<!-- END GENERATED -->

Scalar multiplication on the WebGPU backend with CPU fallback.

## Details

- `A` — `DenseMatrix` operand.
- `scalar` — Factor.
- Returns a `Promise<DenseMatrix>` in f32 precision when the GPU runs.

## Examples

### Basic Examples

```ts
const A = new DenseMatrix([[1, 2]]);
const result = await gpuScale(A, 2);
result.toArray(); // => [[2,4]]
```

## See Also

[`gpuAdd`](gpuAdd.md).
