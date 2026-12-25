# getAssumptionBounds

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/assumptions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/assumptions.ts)

**Surfaces:** functions export

**Usage**

```ts
getAssumptionBounds(varName: string): AssumptionBounds | undefined
```

**See Also:** [`assume`](../a-1/assume.md) · [`assumeAlso`](../a-2/assumeAlso.md) · [`assumeFunction`](../a-2/assumeFunction.md) · [`clearAssumptions`](../c-1/clearAssumptions.md) · [`getAssumptions`](getAssumptions.md) · [`hasAssumption`](hasAssumption.md)
<!-- END GENERATED -->

The interval bounds of an assumed variable.

## Details

- `getAssumptionBounds(varName)` returns the interval bounds that a bounds-style assumption fixes for the variable, or `undefined` when no such bounds were declared (a property assumption such as `'PositiveReals'` stores no interval).

## Examples

### Basic Examples

```ts
getAssumptionBounds('x'); // => undefined
```

## See Also

[`getAssumptions`](getAssumptions.md), [`hasAssumption`](hasAssumption.md), [`assume`](../a-1/assume.md).
