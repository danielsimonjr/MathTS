# hasSymType

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-core.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-core.ts)

**Surfaces:** functions export

**Usage**

```ts
hasSymType(expr: SymInput, type: string): boolean
```

**See Also:** [`argnames`](../a-1/argnames.md) · [`findSymType`](../f-2/findSymType.md) · [`floatDigits`](../f-2/floatDigits.md) · [`formula`](../f-2/formula.md) · [`has`](has.md) · [`isSymType`](../i-2/isSymType.md) · [`mapSymType`](../m/mapSymType.md) · [`sym`](../s-2/sym.md)
<!-- END GENERATED -->

Whether a subexpression of the type exists.

## Details

- `hasSymType(expr, type)` reports whether the expression holds a subexpression of the selected symbolic type; `isSymType` looks at the top level only.

## Examples

### Basic Examples

```ts
hasSymType('x^2 + 1', 'variable'); // => true
```

## See Also

[`findSymType`](../f-2/findSymType.md), [`isSymType`](../i-2/isSymType.md), [`mapSymType`](../m/mapSymType.md).
