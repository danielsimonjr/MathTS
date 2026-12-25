# getAssumptions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/assumptions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/assumptions.ts)

**Surfaces:** functions export

**Usage**

```ts
getAssumptions(varName: string): Set<string>
```

**See Also:** [`assume`](../a-1/assume.md) · [`assumeAlso`](../a-2/assumeAlso.md) · [`assumeFunction`](../a-2/assumeFunction.md) · [`clearAssumptions`](../c-1/clearAssumptions.md) · [`getAssumptionBounds`](getAssumptionBounds.md) · [`hasAssumption`](hasAssumption.md)
<!-- END GENERATED -->

The stored assumptions of a symbol.

## Details

- `getAssumptions(varName)` returns the set of stored properties of the variable or function; the set is empty without assumptions.

## Examples

### Basic Examples

```ts
assume('x', 'PositiveReals');
[...getAssumptions('x')].join(','); // => 'PositiveReals'
clearAssumptions('x');
```

## See Also

[`hasAssumption`](hasAssumption.md), [`clearAssumptions`](../c-1/clearAssumptions.md), [`assume`](../a-1/assume.md).
