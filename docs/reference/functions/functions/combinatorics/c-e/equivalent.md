# equivalent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
equivalent(...args: readonly unknown[]): boolean
```

**See Also:** [`booleanConsecutiveFunction`](../a-b/booleanConsecutiveFunction.md) · [`booleanConvert`](../a-b/booleanConvert.md) · [`booleanCountingFunction`](../a-b/booleanCountingFunction.md) · [`booleanFunction`](../a-b/booleanFunction.md) · [`booleanMaxterms`](../a-b/booleanMaxterms.md) · [`booleanMinimize`](../a-b/booleanMinimize.md) · [`booleanMinterms`](../a-b/booleanMinterms.md) · [`booleanTable`](../a-b/booleanTable.md)
<!-- END GENERATED -->

Test whether all operands have the same truth value.

## Details

- `equivalent(...args)` is true when every operand is truthy or every operand is falsy.
- Zero or one argument gives true; mixed truth values give false.

## Examples

### Basic Examples

```ts
equivalent(true, true, 1); // => true
equivalent(true, false); // => false
```

### Scope

```ts
equivalent(false, 0, false); // => true
equivalent(true); // => true
```

## See Also

[`conjunction`](conjunction.md) and [`disjunction`](disjunction.md) for the basic connectives, and [`implies`](../h-m/implies.md) for one-way implication.
