# isnan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
isnan(x: number | boolean | bigint | Complex | BigNumber | Fraction | SymValue | string): boolean
isnan(x: unknown): unknown
isnan(x: unknown): unknown
```

**See Also:** [`all`](../a-1/all.md) · [`any`](../a-1/any.md) · [`colon`](../c-1/colon.md) · [`eq`](../e/eq.md) · [`ge`](../g-h/ge.md) · [`gt`](../g-h/gt.md) · [`isequaln`](isequaln.md) · [`isfinite`](isfinite.md)
<!-- END GENERATED -->

NaN-ness of numeric entries.

## Details

- `isnan(x)` is true for entries that are NaN; arrays map elementwise.

## Examples

### Basic Examples

```ts
isnan(NaN); // => true
```

### See Also

`[isfinite](isfinite.md)`, `[isinf](isinf.md)`, `[isequaln](isequaln.md)`
