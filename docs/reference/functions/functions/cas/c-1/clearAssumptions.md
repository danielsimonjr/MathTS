# clearAssumptions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/assumptions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/assumptions.ts)

**Surfaces:** functions export

**Usage**

```ts
clearAssumptions(varName?: string): void
```

**See Also:** [`assume`](../a-1/assume.md) · [`assumeAlso`](../a-2/assumeAlso.md) · [`assumeFunction`](../a-2/assumeFunction.md) · [`getAssumptionBounds`](../g-h/getAssumptionBounds.md) · [`getAssumptions`](../g-h/getAssumptions.md) · [`hasAssumption`](../g-h/hasAssumption.md)
<!-- END GENERATED -->

Clear the assumptions about a symbol.

## Details

- `clearAssumptions(varName?)` drops the stored assumptions of one variable or function, or of every target when the name is omitted.

## Examples

### Basic Examples

```ts
assume('x', 'PositiveReals');
clearAssumptions('x');
hasAssumption('x', 'PositiveReals'); // => false
```

## See Also

[`assume`](../a-1/assume.md), [`assumeAlso`](../a-2/assumeAlso.md), [`hasAssumption`](../g-h/hasAssumption.md).
