# booleanConvert

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
booleanConvert(expr: BooleanExprInput, form: BooleanNormalForm = 'DNF', vars?: readonly string[]): BooleanExprNode
```

**See Also:** [`booleanConsecutiveFunction`](booleanConsecutiveFunction.md) · [`booleanCountingFunction`](booleanCountingFunction.md) · [`booleanFunction`](booleanFunction.md) · [`booleanMaxterms`](booleanMaxterms.md) · [`booleanMinimize`](booleanMinimize.md) · [`booleanMinterms`](booleanMinterms.md) · [`booleanTable`](booleanTable.md) · [`booleanVariables`](booleanVariables.md)
<!-- END GENERATED -->

Convert a Boolean expression into a normal form.

## Details

- `booleanConvert(expr, form)` supports `DNF` (default), `CNF`, `ANF`, `NAND`, `NOR`, `AND`, `OR`, `ESOP`, and `BFF`.
- DNF and CNF forms are minimized; ANF is the algebraic normal form over XOR and AND.
- An optional `vars` array fixes the variable order; an unknown form or more than 20 variables throws.

## Examples

### Basic Examples

```ts
booleanTable(booleanConvert('a && b', 'CNF'), ['a', 'b'], { order: 'ascending' }); // => [false, false, false, true]
booleanTable(booleanConvert('a || b', 'ANF'), ['a', 'b'], { order: 'ascending' }); // => [false, true, true, true]
```

### Scope

```ts
booleanVariables(booleanConvert('a && (b || c)', 'DNF')); // => ["a", "b", "c"]
```

## See Also

[`booleanMinimize`](booleanMinimize.md) for minimization to DNF or CNF and [`booleanTable`](booleanTable.md) for evaluating the result.
