# unwrapPhase

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/phase.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/phase.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
unwrapPhase(phase: number[] | Float64Array, options?: UnwrapPhaseOptions): number[]
unwrapPhase(phase: number[][], options: UnwrapPhaseOptions): number[][]
unwrapPhase(phase: VectorMatrix, options?: UnwrapPhaseOptions): OutputMatrix
```

**See Also:** [`groupDelay`](../g/groupDelay.md)
<!-- END GENERATED -->

Unwrap phase by removing jumps larger than half a period (`numpy.unwrap`).

## Details

- [`phase`](../../signal/p-1/phase.md) — Phase sequence in radians.
- `options` — `{ discont, period }` threshold and period controls.

## Examples

### Basic Examples

```ts
unwrapPhase([0, 3, 6]); // => [0, 3, 6]
```

## See Also

[`groupDelay`](../g/groupDelay.md) derives from the phase.
