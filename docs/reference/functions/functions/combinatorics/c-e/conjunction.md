# conjunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
conjunction(...args: readonly unknown[]): boolean
```

**See Also:** [`booleanConsecutiveFunction`](../a-b/booleanConsecutiveFunction.md) · [`booleanConvert`](../a-b/booleanConvert.md) · [`booleanCountingFunction`](../a-b/booleanCountingFunction.md) · [`booleanFunction`](../a-b/booleanFunction.md) · [`booleanMaxterms`](../a-b/booleanMaxterms.md) · [`booleanMinimize`](../a-b/booleanMinimize.md) · [`booleanMinterms`](../a-b/booleanMinterms.md) · [`booleanTable`](../a-b/booleanTable.md)
<!-- END GENERATED -->

Compute the logical AND of any number of truthy or falsy operands.

## Details

- `conjunction(...args)` is true exactly when every argument is truthy, using the logical truthiness rules of the Boolean helpers.
- It is vacuously true when called with no arguments.

## Examples

### Basic Examples

```ts
conjunction(true, 1, 'ok'); // => true
conjunction(true, 0); // => false
```

### Scope

```ts
conjunction(); // => true
conjunction(true, true, true); // => true
```

## See Also

[`disjunction`](disjunction.md) for OR, [`nand`](../n-r/nand.md) for the negation, and [`allTrue`](../a-b/allTrue.md) for a predicate over an array.
