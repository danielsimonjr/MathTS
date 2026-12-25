# transformationFunctions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/symbolic-simplify.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/symbolic-simplify.ts)

**Surfaces:** functions export

**Usage**

```ts
transformationFunctions(...fns: TransformationStep[]): TransformationFunctionsSpec
```

**See Also:** [`complexityFunction`](../c-3/complexityFunction.md) · [`excludedForms`](../e-1/excludedForms.md) · [`generateConditions`](../g/generateConditions.md) · [`timeConstraint`](timeConstraint.md)
<!-- END GENERATED -->

Control the candidate rewrites tried by `casSimplify` and `fullSimplify` (Mathematica `TransformationFunctions` option).

## Details

- `functions` — `'automatic'` (keeps the built-in rules alongside the custom ones) or custom rewriter functions; a value that is neither throws a `TypeError`.
- Returns a `TransformationFunctions` specification to pass as an option.

## Examples

### Basic Examples

```ts
transformationFunctions('automatic'); // => { kind: 'TransformationFunctions', functions: ['automatic'] }
```

## See Also

[`excludedForms`](../e-1/excludedForms.md) protects subexpressions instead.
