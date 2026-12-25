# rationalize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-15.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-15.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rationalize(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
rationalize(...args: unknown[]): unknown
```

**See Also:** [`derivative`](../d-h/derivative.md) · [`symbolicEqual`](../s-t/symbolicEqual.md)
<!-- END GENERATED -->

Rewrite an expression as a single rational function.

## Details

- `rationalize(expr)` converts the parsed expression into one fraction of polynomials (numerator over denominator) and returns the simplified node.
- Text parses first; an already-parsed `Node` passes through. A form without a rational rewrite throws.

## Examples

### Basic Examples

```ts
rationalize('1/(2x) + 2/x').toString(); // => "5 * x / (2 * x ^ 2)"
```

## See Also

[`simplify`](../s-t/simplify.md) applies the general simplifier instead of the rational form, and [`derivative`](../d-h/derivative.md) is one step the rational form supports.
