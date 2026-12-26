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

- The stub runtime allocates successive blocks in linear memory. Resetting lets later calls reuse those bytes without shrinking the WebAssembly memory.
- A reset invalidates every outstanding pointer and managed reference. Finish using the objects and copy results to JavaScript first.
- The JavaScript wrapper normally resets automatically after the outermost adapted call when no managed references are live. Direct calls to `__new` or `__pin` suspend automatic resets until the next explicit `heap_reset`.

## Examples

### Basic Examples

```ts
wasm.heap_reset();
wasm.array_sum(new Float64Array([1, 2, 3])); // => 6
```

## See Also

[__new](__new.md) allocates on the bump heap, and the `abort_*` accessors of the same module read a pending trap record.
