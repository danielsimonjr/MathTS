# majority

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-satisfiability.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-satisfiability.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
majority(...args: readonly unknown[]): boolean
```

**See Also:** [`satisfiabilityCount`](../s-u/satisfiabilityCount.md) · [`satisfiabilityInstances`](../s-u/satisfiabilityInstances.md) · [`unateQ`](../s-u/unateQ.md)
<!-- END GENERATED -->

Take a strict-majority vote over truthy and falsy operands.

## Details

- `majority(...args)` is true when more than half of the arguments are truthy.
- A tie and the empty call give false; `NaN`, zero, `null`, and `undefined` count as false.

## Examples

### Basic Examples

```ts
majority(true, false, true); // => true
majority(true, false); // => false
```

### Scope

```ts
majority(NaN, null, 1); // => false
majority(); // => false
```

## See Also

[`conjunction`](../c-e/conjunction.md), [`disjunction`](../c-e/disjunction.md), and [`allTrue`](../a-b/allTrue.md) for other aggregate truth tests.
