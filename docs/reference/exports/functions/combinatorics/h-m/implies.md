# implies

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
implies(p: unknown, q: unknown): boolean
```

**See Also:** [`booleanConsecutiveFunction`](../a-b/booleanConsecutiveFunction.md) · [`booleanConvert`](../a-b/booleanConvert.md) · [`booleanCountingFunction`](../a-b/booleanCountingFunction.md) · [`booleanFunction`](../a-b/booleanFunction.md) · [`booleanMaxterms`](../a-b/booleanMaxterms.md) · [`booleanMinimize`](../a-b/booleanMinimize.md) · [`booleanMinterms`](../a-b/booleanMinterms.md) · [`booleanTable`](../a-b/booleanTable.md)
<!-- END GENERATED -->

Compute logical implication p → q.

## Details

- `implies(p, q)` is false only when `p` is truthy and `q` is falsy; it is `!p || q` under the Boolean truthiness rules.

## Examples

### Basic Examples

```ts
implies(true, false); // => false
implies(false, false); // => true
```

### Scope

```ts
implies(true, true); // => true
implies(false, true); // => true
```

## See Also

[`equivalent`](../c-e/equivalent.md) for the biconditional, [`disjunction`](../c-e/disjunction.md) for OR, and [`conjunction`](../c-e/conjunction.md) for AND.
