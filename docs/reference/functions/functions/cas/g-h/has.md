# has

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-core.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-core.ts)

**Surfaces:** functions export

**Usage**

```ts
has(expr: SymInput, subexpr: SymInput | readonly SymInput[]): boolean
```

**See Also:** [`argnames`](../a-1/argnames.md) · [`findSymType`](../f-2/findSymType.md) · [`floatDigits`](../f-2/floatDigits.md) · [`formula`](../f-2/formula.md) · [`hasSymType`](hasSymType.md) · [`isSymType`](../i-2/isSymType.md) · [`mapSymType`](../m/mapSymType.md) · [`sym`](../s-2/sym.md)
<!-- END GENERATED -->

Whether an expression holds a symbol.

## Details

- `has(expr, name)` is true when the expression holds the name anywhere.

## Examples

### Basic Examples

```ts
has('x^2 + 1', 'x'); // => true
```

## See Also

[`findSymType`](../f-2/findSymType.md), [`hasSymType`](hasSymType.md), [`syms`](../s-4/syms.md).
