# symFunType

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-function-types.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-function-types.ts)

**Surfaces:** functions export

**Usage**

```ts
symFunType(expr: SymInput): string
symFunType(expr: readonly SymInput[]): string[]
symFunType(expr: readonly (readonly SymInput[])[]): string[][]
symFunType(expr: unknown): unknown
```

**See Also:** [`symfun`](../s-3/symfun.md)
<!-- END GENERATED -->

The symbolic type of a function definition.

## Details

- `symFunType(expr, name?)` reports the kind of the function definition or expression: `'eq'` for `f(...) = ...`, the type of the body otherwise.

## Examples

### Basic Examples

```ts
symFunType('f(x, y) = x^2', 'f'); // => 'eq'
```

### See Also

`[findSymType](../f-2/findSymType.md)`, `[symfun](../s-3/symfun.md)`, `[argnames](../a-1/argnames.md)`
