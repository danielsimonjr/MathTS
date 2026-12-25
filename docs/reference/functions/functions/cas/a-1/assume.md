# assume

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/assumptions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/assumptions.ts)

**Surfaces:** functions export

**Usage**

```ts
assume(targetOrStatement: string, propertyOrRange?: string | AssumptionDomain | Partial<AssumptionBounds>, options?: AssumeOptions): void
```

**See Also:** [`assumeAlso`](../a-2/assumeAlso.md) · [`assumeFunction`](../a-2/assumeFunction.md) · [`clearAssumptions`](../c-1/clearAssumptions.md) · [`getAssumptionBounds`](../g-h/getAssumptionBounds.md) · [`getAssumptions`](../g-h/getAssumptions.md) · [`hasAssumption`](../g-h/hasAssumption.md)
<!-- END GENERATED -->

State an assumption about a symbol.

## Details

- `assume(target, property?, options?)` records a property (`'real'`, `'positive'`, `'integer'`, `'even'`, ...), a domain such as `'PositiveReals'`, or a relational statement about a variable, function name or call.
- `options.replace: true` drops the earlier assumptions about the target.
- Later computations read the assumption; `getAssumptions` and `hasAssumption` read it directly. The assumptions are process state: clear them again when a test or an example is done.

## Examples

### Basic Examples

```ts
assume('x', 'PositiveReals');
hasAssumption('x', 'PositiveReals'); // => true
clearAssumptions('x');
hasAssumption('x', 'PositiveReals'); // => false
```

## See Also

[`assumeAlso`](../a-2/assumeAlso.md), [`getAssumptions`](../g-h/getAssumptions.md), [`clearAssumptions`](../c-1/clearAssumptions.md), [`Limit`](../j-l/Limit.md).
