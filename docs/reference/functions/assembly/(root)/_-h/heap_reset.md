# heap_reset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/heap.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/heap.ts)

**Surfaces:** package root

**Usage**

```ts
heap_reset(): void
```

<!-- END GENERATED -->

Returns the bump pointer of the stub-heap to its start.

## Details

- The binary is built with `--runtime stub`: a bump allocator that never frees, so every managed allocation grows linear memory for good. `heap_reset` returns the bump pointer to the heap start, which bounds memory by the largest single call.
- The reset is safe because nothing persistent lives on the heap: every module-level binding is a scalar, and no bridge holds an AssemblyScript pointer across calls.
- The JS entry wrapper calls `heap_reset` automatically after a guarded call that allocated no raw pointer and holds no outstanding pin, so plain JS-side calls need no manual reset.
- A caller that manages the heap (`__new`, `__pin`) keeps the flag set until it calls `heap_reset` itself.

## Examples

### Basic Examples

```ts
wasm.heap_reset();
wasm.array_sum(new Float64Array([1, 2, 3])); // => 6
```

## See Also

[__new](../_-h/__new.md) allocates on the bump heap, and the `abort_*` accessors of the same module read a pending trap record.
