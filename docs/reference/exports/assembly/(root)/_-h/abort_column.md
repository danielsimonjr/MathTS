# abort_column

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/abort.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/abort.ts)

**Surfaces:** package root

**Usage**

```ts
abort_column(): u32
```

**See Also:** [`abort_file`](abort_file.md) · [`abort_line`](abort_line.md) · [`abort_message`](abort_message.md) · [`abort_take`](abort_take.md)
<!-- END GENERATED -->

Reads the column of the last AssemblyScript `abort`.

## Details

- The binary has no `env.abort` import: its `abort` handler stores the four arguments of an AssemblyScript `abort` in module globals and traps. The host glue throws the `Error` `<message> in <file>:<line>:<column>` and reads the record through the accessors.
- `abort_column()` returns the column argument of the record, and `abort_take` clears the pending flag; the numbers stay valid after `heap_reset`.
- The accessors run unguarded: the JS entry wrapper never wraps an `abort_*` name, so a host translator reads them after it catches the `runtime` error.
- The value stays `0` until a trap records one.

## Examples

### Basic Examples

```ts
wasm.abort_column(); // => 0
```

## See Also

[abort_take](abort_take.md) reports and clears the pending flag, [abort_line](abort_line.md) reads the line, and [abort_message](abort_message.md) reads the message pointer.
