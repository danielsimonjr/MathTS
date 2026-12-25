# abort_message

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/abort.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/abort.ts)

**Surfaces:** package root

**Usage**

```ts
abort_message(): usize
```

**See Also:** [`abort_column`](abort_column.md) · [`abort_file`](abort_file.md) · [`abort_line`](abort_line.md) · [`abort_take`](abort_take.md)
<!-- END GENERATED -->

Reads the message pointer of the last AssemblyScript `abort`.

## Details

- The `abort` handler of the binary stores the four arguments of an AssemblyScript `abort` in module globals and traps. The host glue throws an `Error` whose text is `<message> in <file>:<line>:<column>`, and reads the record through these accessors.
- `abort_message()` returns the byte pointer of the message string, not the string itself; the caller lifts it with the bindings' `__liftString`.
- The value stays `0` until a trap records one, and the numbers stay valid after `heap_reset`, because the message and file pointers name static strings.
- The accessors run unguarded: the JS entry wrapper never wraps an `abort_*` name, so a host translator reads them after it catches the trap error.

## Examples

### Basic Examples

```ts
wasm.abort_message(); // => 0
```

## See Also

[abort_take](abort_take.md) reports and clears the pending flag, [abort_line](abort_line.md) reads the line, and [abort_column](abort_column.md) reads the column.
