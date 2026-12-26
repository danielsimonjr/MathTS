# handleRequest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/rpc.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/rpc.ts)

**Surfaces:** package root

**Usage**

```ts
function handleRequest(session: Session, request: JsonRpcRequest): Promise<HandleResult>;
```

<!-- END GENERATED -->

Route one JSON-RPC 2.0 request to a workbook session.

## Details

- `handleRequest(session, request)` maps the request's method to a `Session` call and returns a promise for the routing result: the `response`, the `cell/event` notifications to send before it, and a `shutdown` flag that is set for the `shutdown` method. The function does no I/O on stdin or stdout.
- The routed methods are `open`, `describe`, `validate`, `graph`, `run`, `cell/add`, `cell/edit`, `cell/rm`, `cell/move`, `cell/rename`, `meta/get`, `meta/set`, `save`, `capabilities`, `functions` and `shutdown`. A `run` returns one `cell/event` notification per executor event.
- The function does not throw for errors in a request: no string `method` answers with error code -32600, an unknown method with -32601, a missing `path` for `open` with -32602, and an exception from a session method with -32603 and its message. The response `id` is `null` when the request has no `id`.

## Examples

### Basic Examples

```ts
typeof handleRequest; // => 'function'
handleRequest.constructor.name; // => 'AsyncFunction'
```

### Scope

Every call returns a promise, so its value is stated in prose in this section. `handleRequest` with no method answers `-32600` with the message `Invalid request: missing method`, and an unknown method answers `-32601`.

## See Also

[`createExecutor`](createExecutor.md) runs one workbook executor directly, without the session layer.
