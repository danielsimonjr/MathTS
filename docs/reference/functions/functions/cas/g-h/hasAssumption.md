# hasAssumption

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/assumptions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/assumptions.ts)

**Surfaces:** functions export

**Usage**

```ts
hasAssumption(varName: string, property: string): boolean
```

**See Also:** [`assume`](../a-1/assume.md) · [`assumeAlso`](../a-2/assumeAlso.md) · [`assumeFunction`](../a-2/assumeFunction.md) · [`clearAssumptions`](../c-1/clearAssumptions.md) · [`getAssumptionBounds`](getAssumptionBounds.md) · [`getAssumptions`](getAssumptions.md)
<!-- END GENERATED -->

Whether an assumption is stored.

## Details

- `hasAssumption(varName, property)` is true when the target is known to satisfy the property; the implication is closed (`'positive'` implies `'nonnegative'` and `'nonzero'`).

## Examples

### Basic Examples

```ts
assume('q', 'integer');
hasAssumption('q', 'rational'); // => true
clearAssumptions('q');
hasAssumption('q', 'integer'); // => false
```

## See Also

[`getAssumptions`](getAssumptions.md), [`assume`](../a-1/assume.md), [`clearAssumptions`](../c-1/clearAssumptions.md).
