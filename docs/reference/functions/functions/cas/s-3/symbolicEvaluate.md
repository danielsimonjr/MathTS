# symbolicEvaluate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/worksheet-host/symbolic-steps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/worksheet-host/symbolic-steps.ts)

**Surfaces:** functions export

**Usage**

```ts
symbolicEvaluate(expression: string, steps: readonly SymbolicStep[] = []): unknown
```

<!-- END GENERATED -->

Evaluate the steps of a symbolic worksheet.

## Details

- `symbolicEvaluate(expr, options?)` runs the expression through the symbolic step host: it simplifies, differentiates, integrates and rewrites the steps it recognizes, and returns the step records.

## Examples

### Basic Examples

```ts
symbolicEvaluate('x^2 + x'); // => '(x)*(x + 1)'
```

### See Also

`[worksheet](../t-z/worksheet.md)`, `[casSimplify](../c-1/casSimplify.md)`, `[casDerivative](../c-1/casDerivative.md)`
