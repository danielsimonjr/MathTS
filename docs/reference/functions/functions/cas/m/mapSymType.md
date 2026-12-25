# mapSymType

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-core.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-core.ts)

**Surfaces:** functions export

**Usage**

```ts
mapSymType(expr: SymInput, type: string, fn: (subexpr: string) => SymInput): string
```

**See Also:** [`argnames`](../a-1/argnames.md) · [`findSymType`](../f-2/findSymType.md) · [`floatDigits`](../f-2/floatDigits.md) · [`formula`](../f-2/formula.md) · [`has`](../g-h/has.md) · [`hasSymType`](../g-h/hasSymType.md) · [`isSymType`](../i-2/isSymType.md) · [`sym`](../s-2/sym.md)
<!-- END GENERATED -->

Rewrite the subexpressions of one symbolic type.

## Details

- `mapSymType(expr, type, fn)` applies `fn` to every subexpression of the selected symbolic type in traversal order and returns the rewritten expression string.

## Examples

### Basic Examples

```ts
mapSymType('sin(x) + 1', 'variable', (s) => 'y'); // => 'y(y) + 1'
```

## See Also

[`findSymType`](../f-2/findSymType.md), [`hasSymType`](../g-h/hasSymType.md), [`isSymType`](../i-2/isSymType.md).
