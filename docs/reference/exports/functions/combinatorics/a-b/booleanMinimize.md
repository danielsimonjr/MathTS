# booleanMinimize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
booleanMinimize(expr: BooleanExprInput, form: 'DNF' | 'CNF' | 'ANF' | 'NAND' | 'NOR' = 'DNF', vars?: readonly string[]): BooleanExprNode
```

**See Also:** [`booleanConsecutiveFunction`](booleanConsecutiveFunction.md) · [`booleanConvert`](booleanConvert.md) · [`booleanCountingFunction`](booleanCountingFunction.md) · [`booleanFunction`](booleanFunction.md) · [`booleanMaxterms`](booleanMaxterms.md) · [`booleanMinterms`](booleanMinterms.md) · [`booleanTable`](booleanTable.md) · [`booleanVariables`](booleanVariables.md)
<!-- END GENERATED -->

Minimize a Boolean expression with exact prime-implicant cover selection.

## Details

- `booleanMinimize(expr, form)` returns an equivalent minimized expression in `DNF` (default), `CNF`, `ANF`, `NAND`, or `NOR`.
- It generates prime implicants and uses exact minimum-cover selection rather than a greedy cover.
- The variable count is capped at 20; the worst-case cost is exponential in the number of variables.

## Examples

### Basic Examples

```ts
booleanTable(booleanMinimize('(!a && b) || (a && b)'), ['a', 'b'], { order: 'ascending' }); // => [false, true, false, true]
booleanVariables(booleanMinimize('a && (a || b)')); // => ["a"]
```

### Scope

```ts
booleanTable(booleanMinimize('a || (!a && b)', 'CNF'), ['a', 'b'], { order: 'ascending' }); // => [false, true, true, true]
```

## See Also

[`booleanConvert`](booleanConvert.md) for non-minimizing conversions and [`booleanTable`](booleanTable.md) for checking equivalence.
