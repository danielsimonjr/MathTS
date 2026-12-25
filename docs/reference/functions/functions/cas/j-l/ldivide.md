# ldivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
ldivide(a: unknown, b: unknown): unknown
```

**See Also:** [`all`](../a-1/all.md) · [`any`](../a-1/any.md) · [`colon`](../c-1/colon.md) · [`eq`](../e/eq.md) · [`ge`](../g-h/ge.md) · [`gt`](../g-h/gt.md) · [`isequaln`](../i-2/isequaln.md) · [`isfinite`](../i-2/isfinite.md)
<!-- END GENERATED -->

Left division of numeric or symbolic operands.

## Details

- `ldivide(a, b)` computes the left division: matrix `a` divided into `b` (`a\b` in MATLAB notation); scalars divide numerically.

## Examples

### Basic Examples

```ts
ldivide(2, 6); // => 3
ldivide([[2]], [[6]]); // => [[3]]
```

### See Also

`[mtimes](../m/mtimes.md)`, `[symLinsolve](../s-2/symLinsolve.md)`, `[colon](../c-1/colon.md)`
