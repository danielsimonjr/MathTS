# print

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/string.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/string.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
print(...args: unknown[]): string
```

**See Also:** [`bin`](../b-1/bin.md) · [`format`](../f-1/format.md) · [`hex`](../h-3/hex.md) · [`oct`](../o/oct.md)
<!-- END GENERATED -->

Interpolate values into a string template.

## Details

- `template` — String with `$key` (or `$0`, `$1`, ...) placeholders.
- `values` — Object or array of values; non-strings convert through [`format`](../f-1/format.md).
- [`precision`](../../../core/numeric/a-s/precision.md) — Optional precision passed to [`format`](../f-1/format.md).

## Examples

### Basic Examples

```ts
print('Hello $name!', { name: 'World' }); // => 'Hello World!'
print('$0 and $1', ['apples', 'bananas']); // => 'apples and bananas'
```

## See Also

[[`format`](../f-1/format.md)](../f-1/format.md) renders a single value.
