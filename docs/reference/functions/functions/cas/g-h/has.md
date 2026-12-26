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

Test whether a symbol occurs in an expression.

## Details

- `has(expr, name)` searches the expression for the whole symbol. A match can occur inside a function argument or in an exponent.

## Examples

### Basic Examples

```ts
has('x^2 + 1', 'x'); // => true
```

### Possible Issues

A longer identifier can contain the same letters without using the symbol.

```ts
has('sin(x)', 'x'); // => true
has('xy + 2', 'x'); // => false
```

## See Also

[`findSymType`](../f-2/findSymType.md), [`hasSymType`](hasSymType.md), [`syms`](../s-4/syms.md).
