# tensorSvdWasm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/svd.ts)

**Surfaces:** package root

**Usage**

```ts
function tensorSvdWasm(
  t: Tensor,
  rowAxes: ReadonlyArray<number>,
  opts?: TensorSvdOpts
): Promise<TensorSvdResult>;
```

**See Also:** [`tensorSvd`](tensorSvd.md)
<!-- END GENERATED -->

Compute the truncated SVD through the async SVD shim (Promise).

## Details

- `tensor.tensorSvdWasm(t, rowAxes, opts?)` returns a `Promise<TensorSvdResult>` with the same arguments, truncation options and result shape as `tensorSvd`.
- The AssemblyScript WASM SVD kernel was retired (it measured slower than JavaScript), so the call delegates to the pure-JS implementation through an async shim and returns the same numbers.
- The async form stays for callers that keep a uniform `await` surface across backends.

## Examples

### Basic Examples

```ts
// const t = tensor.Tensor.fromArray([[3, 0], [0, 2], [0, 0]]);
// const r = await tensor.tensorSvdWasm(t, [0]);
// Array.from(r.S.data) holds the retained singular values, as in the tensorSvd example.
```

## See Also

[`tensorSvd`](tensorSvd.md) is the synchronous form with the same result.
