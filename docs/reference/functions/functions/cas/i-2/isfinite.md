# isfinite

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
isfinite(x: number | boolean | bigint | Complex | BigNumber | Fraction | SymValue | string): boolean
isfinite(x: unknown): unknown
isfinite(x: unknown): unknown
```

**See Also:** [`all`](../a-1/all.md) · [`any`](../a-1/any.md) · [`colon`](../c-1/colon.md) · [`eq`](../e/eq.md) · [`ge`](../g-h/ge.md) · [`gt`](../g-h/gt.md) · [`isequaln`](isequaln.md) · [`isinf`](isinf.md)
<!-- END GENERATED -->

Finite-ness of numeric entries.

## Details

- `isfinite(x)` is true for entries that are finite numbers or symbolic expressions that evaluate finite; arrays map elementwise.

## Examples

### Basic Examples

```ts
isfinite(3.5); // => true
isfinite(Infinity); // => false
```

### See Also

`[isinf](isinf.md)`, `[isnan](isnan.md)`, `[logical](../j-l/logical.md)`
