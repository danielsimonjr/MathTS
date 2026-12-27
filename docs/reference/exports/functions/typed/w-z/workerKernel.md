# workerKernel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/fast-paths/worker-kernels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/fast-paths/worker-kernels.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
workerKernel(name: string, ...params: number[]): string
```

<!-- END GENERATED -->

Source code of the worker kernel of an element-wise special function or distribution.

## Details

- `name` — Kernel name.
- `...params` — Scalar parameters (all must be numbers).
- Give the source to `computePool.applyKernel`; the worker result equals the synchronous result bit for bit.

## Examples

### Basic Examples

```ts
workerKernel('besselK', 1).length > 0; // => true
```

## See Also

[`besselK`](../b-1/besselK.md) evaluates the function used in the kernel example.
