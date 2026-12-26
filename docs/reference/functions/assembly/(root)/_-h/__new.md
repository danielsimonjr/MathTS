# __new

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** `assembly/build/mathts.d.ts` (generated runtime declarations)

**Surfaces:** package root

**Usage**

```ts
__new(size: number, id: number): number
```

**See Also:** [`__collect`](__collect.md) · [`__pin`](__pin.md) · [`__unpin`](__unpin.md)
<!-- END GENERATED -->

Allocates `size` bytes on the AssemblyScript managed heap.

## Details

- `__new(size, id)` returns the byte pointer of a fresh allocation, and throws if the allocation exceeds the runtime limit or memory cannot grow.
- `id` is the class id of the runtime type (`0` for plain memory, `1` for an `ArrayBuffer`): the binary keeps the ids in `__rtti_base`.
- The stub runtime is a bump allocator: `__new` never reuses a released block, and the pointers of successive allocations grow.
- The JS entry wraps `__new` in its guard, so an allocation marks the module as holding raw pointers and the automatic `heap_reset` of the wrapper stays off until a call to `heap_reset` clears it.

## Examples

### Basic Examples

```ts
wasm.__new(8, 1) > 0; // => true
```

## See Also

[__pin](__pin.md) returns the pointer unchanged in the stub runtime, and [heap_reset](heap_reset.md) releases every allocation at once.
