# xnor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/logical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/logical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
xnor(...args: unknown[]): unknown
```

**See Also:** [`and`](../a-1/and.md) · [`not`](../n-1/not.md) · [`nullish`](../n-1/nullish.md) · [`or`](../o/or.md) · [`xor`](xor.md)
<!-- END GENERATED -->

Logical XNOR, the negation of [`xor`](xor.md) (Wolfram `Xnor`).

## Details

- `...args` — Same types as [`and`](../a-1/and.md); `xnor()` is `true` and `xnor(a)` is `not(a)`.

## Examples

### Basic Examples

```ts
xnor(1, 0); // => false
xnor(1, 2); // => true
```

## See Also

[[`xor`](xor.md)](xor.md) is the negation.
