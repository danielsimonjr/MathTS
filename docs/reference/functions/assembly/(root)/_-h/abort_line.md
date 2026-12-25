# abort_line

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/abort.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/abort.ts)

**Surfaces:** package root

**Usage**

```ts
abort_line(): u32
```

**See Also:** [`abort_column`](abort_column.md) · [`abort_file`](abort_file.md) · [`abort_message`](abort_message.md) · [`abort_take`](abort_take.md)
<!-- END GENERATED -->

Reads the line of the last AssemblyScript `abort`.

## Details

- The `abort` handler of the binary stores the four arguments of an AssemblyScript `abort` in module globals and traps. The host glue throws an `Error` whose text is `<message> in <file>:<line>:<column>`, and reads the record through these accessors.
- `abort_line()` returns the line, and `abort_take` clears the pending flag; the numbers stay valid after `heap_reset`.
- The value stays `0` until a trap records one.
- The accessors run unguarded: the JS entry wrapper never wraps an `abort_*` name, so a host translator reads them after it catches the trap error.

## Examples

### Basic Examples

```ts
wasm.abort_line(); // => 0
```

## See Also

[abort_take](abort_take.md) reports and clears the pending flag, [abort_column](abort_column.md) reads the column, and [abort_file](abort_file.md) reads the file pointer.
