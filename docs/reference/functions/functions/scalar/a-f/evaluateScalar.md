# evaluateScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-eval.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-eval.ts)

**Surfaces:** functions export

**Usage**

```ts
evaluateScalar(node: unknown, scope: ScalarScope = {}): number
```

<!-- END GENERATED -->

Evaluates a `ScalarNode` tree to one number with MathTS numeric functions.

## Details

- Symbol lookup follows the caller scope, then a decimal literal spelling (`'2'`, `'-1'`, `'1e-3'`); `pi` and `e` are not built in, a scope entry is required.
- `+ - * /` fold left to right; an empty `+` or `-` is `0`, an empty `*` or `/` is `1`; `'-'` with one argument negates. `^` calls MathTS `pow`.
- A non-finite operator or call result throws `ScalarEvalError` — including `sqrt` of a negative argument; a bare symbol or number is returned as stored, even non-finite.
- A formula string is rejected: normalize it with `scalar.from(...)` first. `ln` lowers to natural `log`, `log` lowers to `log10`.

## Examples

### Basic Examples

```ts
evaluateScalar(scalar.op('+', [scalar.symbol('x'), scalar.number(1)]), { x: 2 }); // => 3
scalarToEquationString(scalar.call('ln', scalar.symbol('x'))); // => 'log(x)'
```

### Possible Issues

```ts
let rejected = false;
try {
  evaluateScalar(scalar.call('sqrt', scalar.symbol('x')), { x: -1 });
} catch (e) {
  rejected = e instanceof ScalarEvalError;
}
rejected; // => true
```

## See Also

[`compileScalar`](compileScalar.md) batches the same evaluation over columns, and [`scalarToEquationString`](../p-s/scalarToEquationString.md) renders a tree.
