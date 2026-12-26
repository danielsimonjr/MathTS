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

Test numeric entries for `NaN`.

## Details

- The scalar result is a boolean. For an array, each entry becomes a boolean at the same position. Infinite values give `false`.

## Examples

### Basic Examples

```ts
isnan(NaN); // => true
```

### Scope

Locate missing numeric entries without flagging infinities.

```ts
isnan([0, NaN, Infinity]); // => [false, true, false]
```

## See Also

[`isfinite`](isfinite.md), [`isinf`](isinf.md), [`isequaln`](isequaln.md)
