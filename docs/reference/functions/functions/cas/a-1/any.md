# any

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
any(a: ArrayOpsInput, axis?: number | readonly number[] | null | 'all' | ArrayReductionOptions, options?: ArrayReductionOptions): boolean | NestedValues<boolean>
any(x: unknown, axisOrOpts?: number | readonly number[] | null | 'all' | ArrayReductionOptions, options?: ArrayReductionOptions): unknown
any(x: unknown, axisOrOpts?: number | readonly number[] | null | 'all' | ArrayReductionOptions, options?: ArrayReductionOptions): unknown
```

**See Also:** [`all`](all.md) · [`colon`](../c-1/colon.md) · [`eq`](../e/eq.md) · [`ge`](../g-h/ge.md) · [`gt`](../g-h/gt.md) · [`isequaln`](../i-2/isequaln.md) · [`isfinite`](../i-2/isfinite.md) · [`isinf`](../i-2/isinf.md)
<!-- END GENERATED -->

Whether an entry passes a test.

## Details

- `any(list, test?)` gives `true` when at least one entry of the list is truthy (or passes `test`); an empty list gives `false`.

## Examples

### Basic Examples

```ts
any([false, true]); // => true
```

## See Also

[`all`](all.md), [`symMax`](../s-2/symMax.md), [`symMin`](../s-3/symMin.md).
