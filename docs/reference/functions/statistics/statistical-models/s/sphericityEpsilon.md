# sphericityEpsilon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/repeated-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/repeated-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
sphericityEpsilon(rmOrData: RepeatedMeasuresModel | NativeMatrixInput<readonly (readonly number[])[]>, contrast?: readonly (readonly number[])[]): SphericityEpsilonResult
```

**See Also:** [`fitrm`](../f/fitrm.md) · [`mauchly`](../m-o/mauchly.md) · [`ranova`](../p-r/ranova.md)
<!-- END GENERATED -->

Sphericity correction epsilons of a repeated-measures model.

## Details

- `sphericityEpsilon(rmOrData, contrast?)` accepts the `fitrm` model (or the raw data) and returns `{ uncorrected, greenhouseGeisser, huynhFeldt, lowerBound }`: the uncorrected `1`, the Greenhouse-Geisser estimate, the Huynh-Feldt estimate and the `1 / (numMeasures - 1)` lower bound.

## Examples

### Basic Examples

```ts
const m = fitrm([
  [1, 2, 3],
  [2, 3, 4],
  [3, 4, 5],
]);
Math.round(sphericityEpsilon(m).greenhouseGeisser * 1e12) / 1e12; // => 0.5
```

## See Also

[`mauchly`](../m-o/mauchly.md) tests sphericity, and [`ranova`](../p-r/ranova.md) applies these corrections.
