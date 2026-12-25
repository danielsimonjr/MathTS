# computeUncertainty

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/propagate-uncertainty.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/propagate-uncertainty.ts)

**Surfaces:** functions export

**Usage**

```ts
computeUncertainty(expr: UncertaintyExpression, values: Readonly<Record<string, UncertaintyInput>>, sigmas?: Readonly<Record<string, number>>, options?: UncertaintyPropagationOptions): UncertaintyPropagationResult
```

**See Also:** [`propagateUncertainty`](../p-q/propagateUncertainty.md)
<!-- END GENERATED -->

The uncertainty of a computation from its inputs.

## Details

- `computeUncertainty(expr, values)` evaluates the expression at the object of input values and returns `{ value, sigma, partials }`: the value, the propagated standard uncertainty from the input uncertainties, and the sensitivity of each input.
- `values` maps each input name to a number or a constant; the function receives that object as its argument.

## Examples

### Basic Examples

```ts
computeUncertainty('a + b', { a: 1, b: 2 }); // => { value: 3, sigma: 0, partials: { a: 1, b: 1 } }
```

## See Also

[`propagateUncertainty`](../p-q/propagateUncertainty.md), [`vpa`](../t-z/vpa.md), [`worksheet`](../t-z/worksheet.md).
