# assumeFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/assumptions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/assumptions.ts)

**Surfaces:** functions export

**Usage**

```ts
assumeFunction(fnOrCall: string, property: string | AssumptionDomain, options?: AssumeOptions): void
```

**See Also:** [`assume`](../a-1/assume.md) · [`assumeAlso`](assumeAlso.md) · [`clearAssumptions`](../c-1/clearAssumptions.md) · [`getAssumptionBounds`](../g-h/getAssumptionBounds.md) · [`getAssumptions`](../g-h/getAssumptions.md) · [`hasAssumption`](../g-h/hasAssumption.md)
<!-- END GENERATED -->

State an assumption about a symbolic function.

## Details

- `assumeFunction(fnOrCall, property, options?)` records a property of the function `f` or the call `f(x)`; the properties are the known ones (`real`, `integer`, `even`, ...); `options.replace: true` drops the earlier ones.

## Examples

### Basic Examples

```ts
assumeFunction('g', 'integer');
hasAssumption('g', 'integer'); // => true
clearAssumptions('g');
```

## See Also

[`assume`](../a-1/assume.md), [`hasAssumption`](../g-h/hasAssumption.md), [`getAssumptions`](../g-h/getAssumptions.md).
