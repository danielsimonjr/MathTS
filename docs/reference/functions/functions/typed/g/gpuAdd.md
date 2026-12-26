# gpuAdd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/fast-paths/gpu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/fast-paths/gpu.ts)

**Surfaces:** functions export

**Optional dispatch:** WebGPU (f32). Availability depends on the input and runtime policy.

**Usage**

```ts
function gpuAdd(a: DenseMatrix, b: DenseMatrix): Promise<DenseMatrix>;
```

**See Also:** [`gpuMatmul`](gpuMatmul.md) · [`gpuScale`](gpuScale.md) · [`gpuTranspose`](gpuTranspose.md)
<!-- END GENERATED -->

Matrix addition on the WebGPU backend, falling back to the CPU when no device or the matrices are small.

## Details

- `A`, `B` — `DenseMatrix` operands.
- Returns a `Promise<DenseMatrix>`. WGSL shaders run in f32, so results carry about 7 significant digits, unlike the f64 CPU path.

## Examples

### Basic Examples

```ts
const A = new DenseMatrix([[1, 2]]);
const B = new DenseMatrix([[3, 4]]);
const result = await gpuAdd(A, B);
result.toArray(); // => [[4,6]]
```

## See Also

[`gpuScale`](gpuScale.md) and [`gpuTranspose`](gpuTranspose.md) are the other GPU operations.
