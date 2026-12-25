# all

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
all(a: ArrayOpsInput, axis?: number | readonly number[] | null | 'all' | ArrayReductionOptions, options?: ArrayReductionOptions): boolean | NestedValues<boolean>
all(x: unknown, axisOrOpts?: number | readonly number[] | null | 'all' | ArrayReductionOptions, options?: ArrayReductionOptions): unknown
all(x: unknown, axisOrOpts?: number | readonly number[] | null | 'all' | ArrayReductionOptions, options?: ArrayReductionOptions): unknown
```

**See Also:** [`any`](any.md) · [`colon`](../c-1/colon.md) · [`eq`](../e/eq.md) · [`ge`](../g-h/ge.md) · [`gt`](../g-h/gt.md) · [`isequaln`](../i-2/isequaln.md) · [`isfinite`](../i-2/isfinite.md) · [`isinf`](../i-2/isinf.md)
<!-- END GENERATED -->

Whether every entry passes a test.

## Details

- `all(list, test?)` gives `true` when every entry of the list is truthy (or passes `test`); an empty list gives `true`.

## Examples

### Basic Examples

```ts
all([true, true]); // => true
all([]); // => true
```

## See Also

[`any`](any.md), [`symMax`](../s-2/symMax.md), [`symMin`](../s-3/symMin.md).
