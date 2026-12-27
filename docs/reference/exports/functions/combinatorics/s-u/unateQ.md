# unateQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-satisfiability.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-satisfiability.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
unateQ(expr: BooleanExprInput, literals?: readonly string[]): boolean
```

**See Also:** [`majority`](../h-m/majority.md) · [`satisfiabilityCount`](satisfiabilityCount.md) · [`satisfiabilityInstances`](satisfiabilityInstances.md)
<!-- END GENERATED -->

Test whether a Boolean function is monotone in the specified literals.

## Details

- `unateQ(expr, literals)` is true when the function never decreases as a positive literal goes false to true, or the reverse for a `!`-prefixed literal.
- The default tests every variable as a positive literal; the test uses the function values, not the shape of the formula.
- A malformed literal or more than 20 variables throws.

## Examples

### Basic Examples

```ts
unateQ('a & !b'); // => false
unateQ('a & !b', ['a', '!b']); // => true
```

### Scope

```ts
unateQ('a | (!a & b)'); // => true
unateQ('a', ['other', '!other']); // => true
```

## See Also

[`satisfiableQ`](satisfiableQ.md) and [`tautologyQ`](tautologyQ.md) for other semantic properties, and [`booleanTable`](../a-b/booleanTable.md) for the values behind the test.
