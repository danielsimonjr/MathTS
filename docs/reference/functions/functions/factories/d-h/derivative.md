# derivative

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-15.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-15.ts)

**Surfaces:** functions export

**Usage**

```ts
derivative(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
derivative(...args: unknown[]): unknown
```

**See Also:** [`rationalize`](../m-r/rationalize.md) · [`symbolicEqual`](../s-t/symbolicEqual.md)
<!-- END GENERATED -->

Symbolic derivative of an expression with respect to a variable.

## Details

- `derivative(expr, v)` parses `expr` with the expression parser (a string or a parsed `Node`) and returns the derivative as an unevaluated `Node`, so printing it shows the simplified rule rather than a value.
- The supported rules cover the arithmetic operators, the common elementwise functions, and chains through `pow`, `sqrt`, `log` and friends; a form it cannot differentiate throws.
- An unknown variable name in `v` raises an error, and the result is not evaluated at a point: use `evaluate` on the derivative node for a numeric value.

## Examples

### Basic Examples

```ts
derivative('x^2 + x', 'x').toString(); // => "2 * x + 1"
derivative('2x^2 + 3x + 4', 'x').toString(); // => "4 * x + 3"
```

## See Also

[`rationalize`](../m-r/rationalize.md) rewrites an expression into a rational form first, and [`symbolicEqual`](../s-t/symbolicEqual.md) checks two derivatives for symbolic equality.
