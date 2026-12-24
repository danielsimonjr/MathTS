# nor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nor(...args: readonly unknown[]): boolean
```

**See Also:** [`booleanConsecutiveFunction`](../a-b/booleanConsecutiveFunction.md) · [`booleanConvert`](../a-b/booleanConvert.md) · [`booleanCountingFunction`](../a-b/booleanCountingFunction.md) · [`booleanFunction`](../a-b/booleanFunction.md) · [`booleanMaxterms`](../a-b/booleanMaxterms.md) · [`booleanMinimize`](../a-b/booleanMinimize.md) · [`booleanMinterms`](../a-b/booleanMinterms.md) · [`booleanTable`](../a-b/booleanTable.md)
<!-- END GENERATED -->

Compute the logical NOR of any number of operands.

## Details

- `nor(...args)` is the negation of `disjunction(...args)`: true exactly when every operand is falsy.
- With no operands the disjunction is false, so `nor()` is true.

## Examples

### Basic Examples

```ts
nor(false, false); // => true
nor(false, true); // => false
```

### Scope

```ts
nor(); // => true
nor(0, false, NaN); // => true
```

## See Also

[`disjunction`](../c-e/disjunction.md) for OR and [`nand`](nand.md) for the dual connective.
