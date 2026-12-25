# nullish

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/logical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/logical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nullish<Left, Right>(left: Left, right: Right): Left extends null | undefined ? Right : Left
```

**See Also:** [`and`](../a-1/and.md) · [`not`](not.md) · [`or`](../o/or.md) · [`xnor`](../w-z/xnor.md) · [`xor`](../w-z/xor.md)
<!-- END GENERATED -->

Nullish coalescing: return the right operand only when the left is `null` or `undefined`.

## Details

- `a`, `b` — Any values; `0`, `false`, and `''` are NOT nullish and return `a`.

## Examples

### Basic Examples

```ts
nullish(null, 5); // => 5
nullish(0, 5); // => 0
```

## See Also

[[`or`](../o/or.md)](../o/or.md) treats falsy values as false.
