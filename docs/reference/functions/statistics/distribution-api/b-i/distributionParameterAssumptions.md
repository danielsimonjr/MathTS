# distributionParameterAssumptions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/parameter-assumptions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/parameter-assumptions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
distributionParameterAssumptions(family: string): DistributionAssumptions
```

**See Also:** [`distributionParameterQ`](distributionParameterQ.md) · [`fitLocScale`](fitLocScale.md)
<!-- END GENERATED -->

Parameter domains and cross-parameter constraints of a family (Wolfram).

## Details

- `distributionParameterAssumptions(family)` takes the family name case-insensitively (SciPy aliases accepted) and returns the parameters with their domains ('real', 'positive', 'nonNegativeInteger', 'positiveInteger', 'integer', 'unitClosed', 'unitHalfOpen') and the relational constraints.

## Examples

### Basic Examples

```ts
distributionParameterAssumptions('Normal').parameters[0].name; // => 'mu'
```

## See Also

[`distributionParameterQ`](distributionParameterQ.md) tests a parameter set against them.
