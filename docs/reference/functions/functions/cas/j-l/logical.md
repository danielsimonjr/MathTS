# logical

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
logical(x: number | boolean | bigint | Complex | BigNumber | Fraction): boolean
logical(x: unknown): unknown
logical(x: unknown): unknown
```

**See Also:** [`all`](../a-1/all.md) · [`any`](../a-1/any.md) · [`colon`](../c-1/colon.md) · [`eq`](../e/eq.md) · [`ge`](../g-h/ge.md) · [`gt`](../g-h/gt.md) · [`isequaln`](../i-2/isequaln.md) · [`isfinite`](../i-2/isfinite.md)
<!-- END GENERATED -->

Symbolic truth values.

## Details

- `logical(x)` converts to the logical value: a number is true when it is not 0, and a symbolic relation evaluates under the assumptions.

## Examples

### Basic Examples

```ts
logical(1); // => true
logical('x > 0'); // => true
```

### See Also

`[all](../a-1/all.md)`, `[any](../a-1/any.md)`, `[isAlways](../i-2/isAlways.md)`
