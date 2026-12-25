# symfun

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-function-types.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-function-types.ts)

**Surfaces:** functions export

**Usage**

```ts
symfun(formula: SymInput, inputs: SymInput | readonly SymInput[], name = 'f'): SymFunction
```

**See Also:** [`symFunType`](../s-2/symFunType.md)
<!-- END GENERATED -->

A symbolic function object.

## Details

- `symfun(formula, inputs?, name?)` builds a `SymFunction` from the expression and the ordered argument names; `call(...)` applies it, and `argnames` and `formula` read it. The formula can hold other variables besides the inputs.
- The inputs are required for an expression that holds variables.

## Examples

### Basic Examples

```ts
symfun('x^2 + y^2', ['x', 'y'], 'f').call(2, 3).expr; // => '13'
```

### See Also

`[argnames](../a-1/argnames.md)`, `[formula](../f-2/formula.md)`, `[symFunType](../s-2/symFunType.md)`, `[syms](../s-4/syms.md)`
