# syms

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-core.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-core.ts)

**Surfaces:** functions export

**Usage**

```ts
syms(...specs: string[]): Record<string, SymExpr>
```

**See Also:** [`argnames`](../a-1/argnames.md) · [`findSymType`](../f-2/findSymType.md) · [`floatDigits`](../f-2/floatDigits.md) · [`formula`](../f-2/formula.md) · [`has`](../g-h/has.md) · [`hasSymType`](../g-h/hasSymType.md) · [`isSymType`](../i-2/isSymType.md) · [`mapSymType`](../m/mapSymType.md)
<!-- END GENERATED -->

Declare symbolic variables and functions.

## Details

- `syms(specs)` declares the names and returns a record that maps each declared name to its `SymExpr` or `SymFunction`; the specs name variables, functions (`'f(x, y)'`), and can end in assumption keywords.
- It is the declaration step of the MATLAB `syms`/`assume` flow.

## Examples

### Basic Examples

```ts
syms('x', 'positive').x.expr; // => 'x'
syms('f(x, y)').f.params; // => ['x', 'y']
```

## See Also

[`assume`](../a-1/assume.md), [`sym`](../s-2/sym.md), [`symfun`](../s-3/symfun.md).
