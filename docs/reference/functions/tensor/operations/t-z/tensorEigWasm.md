# tensorEigWasm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/eig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/eig.ts)

**Surfaces:** package root

**Usage**

```ts
function tensorEigWasm(
  t: Tensor,
  rowAxes: ReadonlyArray<number>,
  opts?: TensorEigOpts
): Promise<TensorEigResult>;
```

**See Also:** [`tensorEig`](tensorEig.md)
<!-- END GENERATED -->

Compute the eigendecomposition through the async eig shim (Promise).

## Details

- `tensor.tensorEigWasm(t, rowAxes, opts?)` returns a `Promise<TensorEigResult>` with the same arguments, option object and result shape as `tensorEig`.
- The AssemblyScript WASM eig kernels were retired (they measured slower than JavaScript), so the call delegates to the pure-JS implementation through an async shim and returns the same numbers.
- The async form stays for callers that keep a uniform `await` surface across backends.

## Examples

### Basic Examples

```ts
// const t = tensor.Tensor.fromArray([[2, 0], [0, 5]]);
// const r = await tensor.tensorEigWasm(t, [0]);
// Array.from(r.eigenvalues.data) holds the real parts, as in the tensorEig example.
```

## See Also

[`tensorEig`](tensorEig.md) is the synchronous form with the same result.
