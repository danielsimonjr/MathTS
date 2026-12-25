# countNonzero

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/index-extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/index-extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
countNonzero(a: ArrayOpsInput, axis?: AxisArgument | CountNonzeroOptions, options?: CountNonzeroOptions): number | NestedValues<number>
```

**See Also:** [`argmax`](../a-1/argmax.md) · [`argmin`](../a-1/argmin.md) · [`nanargmax`](../n-1/nanargmax.md) · [`nanargmin`](../n-1/nanargmin.md)
<!-- END GENERATED -->

Number of non-zero (truthy) values (`numpy.count_nonzero`).

## Details

- `a` — Array input.
- `NaN` counts as non-zero; `false`, `0`, `''`, and exact zero do not.

## Examples

### Basic Examples

```ts
countNonzero([0, 1, 2, NaN]); // => 3
```

## See Also

[[`nonzero`](../n-1/nonzero.md)](../n-1/nonzero.md) returns the positions, [[`numunique`](../n-2/numunique.md)](../n-2/numunique.md) counts distinct values.
