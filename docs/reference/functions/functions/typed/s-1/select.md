# select

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/reductions-selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/reductions-selection.ts)

**Surfaces:** functions export

**Usage**

```ts
select(condlist: readonly ArrayOpsInput[], choicelist: readonly ArrayOpsInput[], defaultValue: ArrayOpsInput = 0): NestedValues<unknown>
```

**See Also:** [`choose`](../c-2/choose.md) · [`findSubscripts`](../f-1/findSubscripts.md) · [`nonzero`](../n-1/nonzero.md) · [`where`](../w-z/where.md)
<!-- END GENERATED -->

Pick from `choicelist` by the first truthy condition in `condlist` (`numpy.select`).

## Details

- `condlist` — Condition lists, checked in order.
- `choicelist` — Choice lists, one per condition.
- `defaultValue` — Used where no condition is truthy (default 0). All operands broadcast to a common shape.

## Examples

### Basic Examples

```ts
select(
  [
    [true, false],
    [false, true],
  ],
  [
    [10, 0],
    [0, 20],
  ]
); // => [10, 20]
```

## See Also

[[`where`](../w-z/where.md)](../w-z/where.md) is the two-way form.
