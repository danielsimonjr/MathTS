# abort_take

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/abort.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/abort.ts)

**Surfaces:** package root

**Usage**

```ts
abort_take(): bool
```

**See Also:** [`abort_column`](abort_column.md) · [`abort_file`](abort_file.md) · [`abort_line`](abort_line.md) · [`abort_message`](abort_message.md)
<!-- END GENERATED -->

Reports and clears the pending flag of the last AssemblyScript `abort`.

## Details

- The `abort` handler of the binary stores the four arguments of an AssemblyScript `abort` in module globals and traps. A host that catches the `WebAssembly.RuntimeError` reads the record through the accessors, and `abort_take()` reports whether the record belongs to an abort.
- A trap that is not an abort (a division by zero, an out-of-bounds memory access) leaves the flag clear, so a host never reads the record of an older abort for its error.
- `abort_take` consumes the flag: one call returns `true` once, and the next returns `false`.
- The accessors run unguarded: the JS entry wrapper never wraps an `abort_*` name.

## Examples

### Basic Examples

```ts
wasm.abort_take(); // => false
```

## See Also

[abort_line](abort_line.md), [abort_column](abort_column.md), [abort_file](abort_file.md) and [abort_message](abort_message.md) read the record once the flag is set.
