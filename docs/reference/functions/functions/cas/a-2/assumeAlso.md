# assumeAlso

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/assumptions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/assumptions.ts)

**Surfaces:** functions export

**Usage**

```ts
assumeAlso(targetOrStatement: string, property?: string | AssumptionDomain | Partial<AssumptionBounds>): void
```

**See Also:** [`assume`](../a-1/assume.md) · [`assumeFunction`](assumeFunction.md) · [`clearAssumptions`](../c-1/clearAssumptions.md) · [`getAssumptionBounds`](../g-h/getAssumptionBounds.md) · [`getAssumptions`](../g-h/getAssumptions.md) · [`hasAssumption`](../g-h/hasAssumption.md)
<!-- END GENERATED -->

Add an assumption without dropping the earlier ones.

## Details

- `assumeAlso(target, property?)` adds another property or statement to the assumptions of the target, alongside the ones already stored.

## Examples

### Basic Examples

```ts
assume('x', 'PositiveReals');
assumeAlso('x', 'integer');
[...getAssumptions('x')].join(','); // => 'PositiveReals,integer'
clearAssumptions('x');
```

```

### See Also

### See Also`[assume](../a-1/assume.md)`, `[getAssumptions](../g-h/getAssumptions.md)`, `[hasAssumption](../g-h/hasAssumption.md)`
```
