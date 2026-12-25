# isSymType

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-core.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-core.ts)

**Surfaces:** functions export

**Usage**

```ts
isSymType(expr: SymInput, type: string): boolean
```

**See Also:** [`argnames`](../a-1/argnames.md) · [`findSymType`](../f-2/findSymType.md) · [`floatDigits`](../f-2/floatDigits.md) · [`formula`](../f-2/formula.md) · [`has`](../g-h/has.md) · [`hasSymType`](../g-h/hasSymType.md) · [`mapSymType`](../m/mapSymType.md) · [`sym`](../s-2/sym.md)
<!-- END GENERATED -->

Whether the top level has the symbolic type.

## Details

- `isSymType(expr, type)` tests only the top level; `hasSymType` searches the subexpressions.

## Examples

### Basic Examples

```ts
isSymType('4', 'constant'); // => true
isSymType('x^2', 'variable'); // => false
```

### See Also

`[findSymType](../f-2/findSymType.md)`, `[hasSymType](../g-h/hasSymType.md)`, `[mapSymType](../m/mapSymType.md)`
