# __collect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** `assembly/build/mathts.d.ts` (generated runtime declarations)

**Surfaces:** package root

**Usage**

```ts
__collect(): void
```

**See Also:** [`__new`](__new.md) · [`__pin`](__pin.md) · [`__unpin`](__unpin.md)
<!-- END GENERATED -->

Runs one collection pass of the AssemblyScript managed heap.

## Details

- The module is built with the AssemblyScript stub runtime, so this export is a compatibility entry: the bump allocator keeps no object graph and the pass frees nothing.
- Every managed allocation (`__new`) stays live until `heap_reset` returns the bump pointer to the heap start.
- Call it through the JS entry unguarded: it never traps and allocates nothing.

## Examples

### Basic Examples

```ts
wasm.__collect();
wasm.abs_f64(-3.5); // => 3.5
```

## See Also

[__new](__new.md) and [__pin](__pin.md) allocate on the managed heap, and [heap_reset](heap_reset.md) releases every allocation at once.
