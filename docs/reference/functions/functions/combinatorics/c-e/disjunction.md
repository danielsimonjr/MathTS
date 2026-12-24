# disjunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
disjunction(...args: readonly unknown[]): boolean
```

**See Also:** [`booleanConsecutiveFunction`](../a-b/booleanConsecutiveFunction.md) · [`booleanConvert`](../a-b/booleanConvert.md) · [`booleanCountingFunction`](../a-b/booleanCountingFunction.md) · [`booleanFunction`](../a-b/booleanFunction.md) · [`booleanMaxterms`](../a-b/booleanMaxterms.md) · [`booleanMinimize`](../a-b/booleanMinimize.md) · [`booleanMinterms`](../a-b/booleanMinterms.md) · [`booleanTable`](../a-b/booleanTable.md)
<!-- END GENERATED -->

Compute the logical OR of any number of truthy or falsy operands.

## Details

- `disjunction(...args)` is true when at least one argument is truthy.
- It is false when called with no arguments.

## Examples

### Basic Examples

```ts
disjunction(false, 0, true); // => true
disjunction(false, 0, NaN); // => false
```

### Scope

```ts
disjunction(); // => false
disjunction(false, 'ok'); // => true
```

## See Also

[`conjunction`](conjunction.md) for AND, [`nor`](../n-r/nor.md) for the negation, and [`anyTrue`](../a-b/anyTrue.md) for a predicate over an array.
