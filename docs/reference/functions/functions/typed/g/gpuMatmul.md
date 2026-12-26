# gpuMatmul

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/fast-paths/gpu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/fast-paths/gpu.ts)

**Surfaces:** functions export

**Optional dispatch:** WebGPU (f32). Availability depends on the input and runtime policy.

**Usage**

```ts
function gpuMatmul(a: DenseMatrix, b: DenseMatrix): Promise<DenseMatrix>;
```

**See Also:** [`gpuAdd`](gpuAdd.md) · [`gpuScale`](gpuScale.md) · [`gpuTranspose`](gpuTranspose.md)
<!-- END GENERATED -->

Matrix multiplication on the WebGPU backend with CPU fallback.

## Details

- `A`, `B` — `DenseMatrix` operands with compatible shapes.
- Returns a `Promise<DenseMatrix>` in f32 precision on the device.

## Examples

### Basic Examples

```ts
const A = new DenseMatrix([
  [1, 2],
  [3, 4],
]);
const B = new DenseMatrix([
  [1, 0],
  [0, 1],
]);
const result = await gpuMatmul(A, B);
result.toArray(); // => [[1,2],[3,4]]
```

## See Also

[`gpuAdd`](gpuAdd.md), [`gpuScale`](gpuScale.md), [`gpuTranspose`](gpuTranspose.md).
