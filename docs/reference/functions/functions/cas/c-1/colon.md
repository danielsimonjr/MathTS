# colon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
colon(start: number, stop: number): number[]
colon(start: number, step: number, stop: number): number[]
colon(start: SymInput, stepOrStop: SymInput, maybeStop?: SymInput): number[] | SymExpr[]
colon(start: SymInput, stepOrStop: SymInput, maybeStop?: SymInput): number[] | SymExpr[]
```

**See Also:** [`all`](../a-1/all.md) · [`any`](../a-1/any.md) · [`eq`](../e/eq.md) · [`ge`](../g-h/ge.md) · [`gt`](../g-h/gt.md) · [`isequaln`](../i-2/isequaln.md) · [`isfinite`](../i-2/isfinite.md) · [`isinf`](../i-2/isinf.md)
<!-- END GENERATED -->

The integer sequence of a range.

## Details

- `colon(a, b)` lists the integers from `a` to `b` inclusive; with a third argument `step` it lists the arithmetic sequence.

## Examples

### Basic Examples

```ts
colon(1, 5); // => [1, 2, 3, 4, 5]
```

## See Also

[`all`](../a-1/all.md), [`any`](../a-1/any.md), [`symCat`](../s-2/symCat.md), [`mtimes`](../m/mtimes.md).
