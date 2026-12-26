# __unpin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** `assembly/build/mathts.d.ts` (generated runtime declarations)

**Surfaces:** package root

**Usage**

```ts
__unpin(ptr: number): void
```

**See Also:** [`__collect`](__collect.md) · [`__new`](__new.md) · [`__pin`](__pin.md)
<!-- END GENERATED -->

Releases one pin of an AssemblyScript managed allocation.

## Details

- Call `__unpin(ptr)` once for each call to `__pin(ptr)`.
- In the stub runtime this operation returns nothing and leaves the allocation in place. Automatic resets stay disabled after a raw allocation or pin.
- Once all raw pointers and managed references are out of use, `heap_reset` lets the allocator reuse the space.

## Examples

### Basic Examples

```ts
const ptr = wasm.__pin(wasm.__new(8, 1));
wasm.__unpin(ptr);
wasm.__pin(ptr) === ptr; // => true
wasm.__unpin(ptr);
```

## See Also

[__pin](__pin.md) takes a pin, and [heap_reset](heap_reset.md) releases every allocation of the bump heap.
