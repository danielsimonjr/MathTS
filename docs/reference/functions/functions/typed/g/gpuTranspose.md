# gpuTranspose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/fast-paths/gpu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/fast-paths/gpu.ts)

**Surfaces:** functions export

**Optional dispatch:** WebGPU (f32). Availability depends on the input and runtime policy.

**Usage**

```ts
function gpuTranspose(a: DenseMatrix): Promise<DenseMatrix>;
```

**See Also:** [`gpuAdd`](gpuAdd.md) · [`gpuMatmul`](gpuMatmul.md) · [`gpuScale`](gpuScale.md)
<!-- END GENERATED -->

Matrix transpose on the WebGPU backend with CPU fallback.

## Details

- `A` — `DenseMatrix` operand.
- Returns a `Promise<DenseMatrix>`.

## Examples

### Basic Examples

```ts
const A = new DenseMatrix([
  [1, 2],
  [3, 4],
]);
const result = await gpuTranspose(A);
result.toArray(); // => [[1,3],[2,4]]
```

## See Also

[`gpuMatmul`](gpuMatmul.md) multiplies on the device.
