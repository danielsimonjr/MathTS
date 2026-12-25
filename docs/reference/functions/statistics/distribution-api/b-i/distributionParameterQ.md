# distributionParameterQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/parameter-assumptions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/parameter-assumptions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
distributionParameterQ(family: string, params: readonly unknown[] | Record<string, unknown>): boolean
```

**See Also:** [`distributionParameterAssumptions`](distributionParameterAssumptions.md) · [`fitLocScale`](fitLocScale.md)
<!-- END GENERATED -->

Test whether parameters satisfy the family's domain assumptions (Wolfram).

## Details

- `distributionParameterQ(family, params)` returns `false` instead of throwing for out-of-domain values; `params` is the positional array or a named record, and cross-parameter constraints (for example `a < b` of the uniform) are checked too.

## Examples

### Basic Examples

```ts
distributionParameterQ('Normal', [0, 1]); // => true
distributionParameterQ('Normal', [0, -1]); // => false
```

## See Also

[`distributionParameterAssumptions`](distributionParameterAssumptions.md) lists the domains.
