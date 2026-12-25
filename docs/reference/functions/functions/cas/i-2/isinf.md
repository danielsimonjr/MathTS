# isinf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
isinf(x: number | boolean | bigint | Complex | BigNumber | Fraction | SymValue): boolean
isinf(x: ArrayOpsInput): NestedValues<boolean>
isinf(x: unknown): unknown
isinf(x: unknown): unknown
```

**See Also:** [`all`](../a-1/all.md) · [`any`](../a-1/any.md) · [`colon`](../c-1/colon.md) · [`eq`](../e/eq.md) · [`ge`](../g-h/ge.md) · [`gt`](../g-h/gt.md) · [`isequaln`](isequaln.md) · [`isfinite`](isfinite.md)
<!-- END GENERATED -->

Infinity-ness of numeric entries.

## Details

- `isinf(x)` is true for entries that are `Infinity` or `-Infinity`; arrays map elementwise, and only real or Complex numeric elements count.

## Examples

### Basic Examples

```ts
isinf(Infinity); // => true
```

### See Also

`[isfinite](isfinite.md)`, `[isnan](isnan.md)`, `[logical](../j-l/logical.md)`
