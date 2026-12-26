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

Pins an AssemblyScript managed allocation and returns its byte pointer.

## Details

- `__pin(ptr)` holds a reference count on the allocation at `ptr`, so `heap_reset` cannot return the heap start while the caller holds the pointer.
- The stub runtime does not move blocks, so `__pin(ptr)` returns `ptr` unchanged; callers read it as `mod.__pin(mod.__new(size, 1))`.
- Pin and unpin in pairs: a pinned block counts as live, and the JS entry wrapper keeps the automatic `heap_reset` off while refs are outstanding.
- `__pin` accepts the pointer as a plain number and returns it as a number; the entry converts with `>>> 0` at the host.

## Examples

### Basic Examples

```ts
const ptr = wasm.__new(8, 1);
wasm.__pin(ptr) === ptr; // => true
wasm.__unpin(ptr);
```

## See Also

[__unpin](__unpin.md) releases a pin, [__new](__new.md) allocates, and [heap_reset](heap_reset.md) bounds the heap between calls.
