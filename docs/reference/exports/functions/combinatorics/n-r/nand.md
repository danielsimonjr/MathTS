# nand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nand(...args: readonly unknown[]): boolean
```

**See Also:** [`booleanConsecutiveFunction`](../a-b/booleanConsecutiveFunction.md) · [`booleanConvert`](../a-b/booleanConvert.md) · [`booleanCountingFunction`](../a-b/booleanCountingFunction.md) · [`booleanFunction`](../a-b/booleanFunction.md) · [`booleanMaxterms`](../a-b/booleanMaxterms.md) · [`booleanMinimize`](../a-b/booleanMinimize.md) · [`booleanMinterms`](../a-b/booleanMinterms.md) · [`booleanTable`](../a-b/booleanTable.md)
<!-- END GENERATED -->

Compute the logical NAND of any number of operands.

## Details

- `nand(...args)` is the negation of `conjunction(...args)`: true when at least one operand is falsy.
- With no operands the conjunction is true, so `nand()` is false.

## Examples

### Basic Examples

```ts
nand(true, true); // => false
nand(true, false); // => true
```

### Scope

```ts
nand(); // => false
nand(true, 0, true); // => true
```

## See Also

[`conjunction`](../c-e/conjunction.md) for AND and [`nor`](nor.md) for the dual connective.
