# where

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/reductions-selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/reductions-selection.ts)

**Surfaces:** functions export

**Usage**

```ts
where(condition: ArrayOpsInput): number[][]
where(condition: ArrayOpsInput, x: ArrayOpsInput, y: ArrayOpsInput): NestedValues<unknown>
where(condition: ArrayOpsInput, x?: ArrayOpsInput, y?: ArrayOpsInput): number[][] | NestedValues<unknown>
```

**See Also:** [`choose`](../c-2/choose.md) · [`findSubscripts`](../f-1/findSubscripts.md) · [`nonzero`](../n-1/nonzero.md) · [`select`](../s-1/select.md)
<!-- END GENERATED -->

Elements chosen from `x` or `y` by a condition; the 1-argument form gives `nonzero(condition)` (`numpy.where`).

## Details

- Three-argument form: `condition`, `x`, `y` broadcast together with right-aligned rules.
- One-argument form: the per-axis indices of the truthy elements.

## Examples

### Basic Examples

```ts
where([true, false], [1, 2], [10, 20]); // => [1, 20]
where([true, false, true]); // => [[0, 2]]
```

## See Also

[[`select`](../s-1/select.md)](../s-1/select.md) chains several conditions, [[`nonzero`](../n-1/nonzero.md)](../n-1/nonzero.md) gives indices only.
