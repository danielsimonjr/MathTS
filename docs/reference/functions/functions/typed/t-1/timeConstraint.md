# timeConstraint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/symbolic-simplify.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/symbolic-simplify.ts)

**Surfaces:** functions export

**Usage**

```ts
timeConstraint(seconds: number): TimeConstraintSpec
```

**See Also:** [`complexityFunction`](../c-3/complexityFunction.md) · [`excludedForms`](../e-1/excludedForms.md) · [`generateConditions`](../g/generateConditions.md) · [`transformationFunctions`](transformationFunctions.md)
<!-- END GENERATED -->

Limit how long the simplification search may run (Mathematica `TimeConstraint` option).

## Details

- `seconds` — Maximum number of seconds; a non-finite or non-positive value throws a `TypeError`.
- Returns a `TimeConstraint` specification to pass as an option to `casSimplify` or `fullSimplify`.

## Examples

### Basic Examples

```ts
timeConstraint(5); // => { kind: 'TimeConstraint', seconds: 5 }
```

## See Also

[`excludedForms`](../e-1/excludedForms.md) and [`transformationFunctions`](transformationFunctions.md) are the other option builders.
