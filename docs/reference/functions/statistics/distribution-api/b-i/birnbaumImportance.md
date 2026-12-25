# birnbaumImportance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/reliability-classifier.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/reliability-classifier.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
birnbaumImportance(system: ReliabilitySystem, reliabilities: readonly f64[], componentIndex: number): f64
birnbaumImportance(system: ReliabilitySystem, reliabilities: readonly f64[]): f64[]
```

**See Also:** [`trainClassifier`](../l-t/trainClassifier.md)
<!-- END GENERATED -->

Birnbaum reliability importance of the components of a coherent system.

## Details

- `birnbaumImportance(system, reliabilities, componentIndex?)` computes the difference `R(1_i, p_-i) - R(0_i, p_-i)`; `system` is a reliability function or a built-in descriptor (`{ type: 'series' }`, `'parallel'`, `{ type: 'kOutOfN', k }`).
- Without the index the result is an array with one entry per component.

## Examples

### Basic Examples

```ts
birnbaumImportance({ type: 'series' }, [0.9, 0.8], 0); // => 0.8
```

## See Also

[`reliabilityDist`](../../process-distributions/r-s/reliabilityDist.md) builds the lifetime distribution of the same structures.
