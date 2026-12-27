# __pin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** `assembly/build/mathts.d.ts` (generated runtime declarations)

**Surfaces:** package root

**Usage**

```ts
__pin(ptr: number): number
```

**See Also:** [`__collect`](__collect.md) · [`__new`](__new.md) · [`__unpin`](__unpin.md)
<!-- END GENERATED -->

Mark an AssemblyScript pointer as in use and return its byte address.

## Details

- The stub runtime returns `ptr` unchanged. Its allocator never moves individual objects.
- Calling `__pin` through the JavaScript wrapper disables automatic heap resets. The wrapper keeps that setting even after `__unpin`.
- Pair each pin with an unpin for compatibility with collecting runtimes. An explicit `heap_reset` invalidates every pointer, including pinned pointers.

## Examples

### Basic Examples

```ts
const ptr = wasm.__new(8, 1);
wasm.__pin(ptr) === ptr; // => true
wasm.__unpin(ptr);
```

## See Also

[__unpin](__unpin.md) releases a pin, [__new](__new.md) allocates, and [heap_reset](heap_reset.md) bounds the heap between calls.
