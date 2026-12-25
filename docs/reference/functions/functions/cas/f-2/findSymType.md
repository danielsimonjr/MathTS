# findSymType

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-core.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-core.ts)

**Surfaces:** functions export

**Usage**

```ts
findSymType(expr: SymInput, type: string): string[]
```

**See Also:** [`argnames`](../a-1/argnames.md) · [`floatDigits`](floatDigits.md) · [`formula`](formula.md) · [`has`](../g-h/has.md) · [`hasSymType`](../g-h/hasSymType.md) · [`isSymType`](../i-2/isSymType.md) · [`mapSymType`](../m/mapSymType.md) · [`sym`](../s-2/sym.md)
<!-- END GENERATED -->

The subexpressions of one symbolic type.

## Details

- `findSymType(expr, type)` returns the subexpression strings of the selected symbolic type in traversal order; `hasSymType` reports whether any exist, and `isSymType` only the top level.

## Examples

### Basic Examples

```ts
findSymType('3', 'constant'); // => ['3']
findSymType('x', 'variable'); // => ['x']
```

## See Also

[`mapSymType`](../m/mapSymType.md), [`isSymType`](../i-2/isSymType.md), [`symFunType`](../s-2/symFunType.md).
