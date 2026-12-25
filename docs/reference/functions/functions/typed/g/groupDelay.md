# groupDelay

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/phase.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/phase.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
groupDelay(numerator: ScientificVector, denominator: ScientificVector, frequencies?: ScientificVector): { w: number[]; delay: number[]; }
```

**See Also:** [`unwrapPhase`](../u-v/unwrapPhase.md)
<!-- END GENERATED -->

Group delay of a digital filter, the negative derivative of its phase response.

## Details

- `numerator`, `denominator` — Filter coefficient arrays.
- `frequencies` — Evaluation frequencies (default grid).
- Returns `{ w, delay }`.

## Examples

### Basic Examples

```ts
groupDelay([1], [1], [0.1, 0.2]).w.length; // => 2
```

## See Also

[`unwrapPhase`](../u-v/unwrapPhase.md).
