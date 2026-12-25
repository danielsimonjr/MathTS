# isAlways

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-logic/logic-cad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-logic/logic-cad.ts)

**Surfaces:** functions export

**Usage**

```ts
isAlways(cond: string | SymValue | boolean, options?: IsAlwaysOptions): boolean
```

**See Also:** [`CylindricalDecomposition`](../c-1/CylindricalDecomposition.md) · [`Exists`](../e/Exists.md) · [`ForAll`](../f-1/ForAll.md) · [`LogicalExpand`](../j-l/LogicalExpand.md)
<!-- END GENERATED -->

Whether a statement holds under assumptions.

## Details

- `isAlways(cond, options?)` decides the relational or Boolean statement under the stored assumptions; `options.for` names the variables to test, and a decision of an identity over them gives `true`.

## Examples

### Basic Examples

```ts
isAlways('x + 0 == x', { for: ['x'] }); // => true
```

## See Also

[`assume`](../a-1/assume.md), [`ForAll`](../f-1/ForAll.md), [`Resolve`](../r/Resolve.md), `symbolicEqual.
