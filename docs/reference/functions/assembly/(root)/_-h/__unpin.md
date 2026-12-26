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

- `__unpin(ptr)` drops the reference count that `__pin` took on the block at `ptr` and returns nothing.
- The stub runtime never frees on `__unpin` — the block stays allocated until `heap_reset` returns the bump pointer to the heap start.
- Keep pairs balanced: an outstanding pin keeps `refcounts` non-empty, and the JS entry wrapper then holds the automatic `heap_reset` back.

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
