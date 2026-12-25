# refine

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/simplify-api.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/simplify-api.ts)

**Surfaces:** functions export

**Usage**

```ts
refine(expr: string, assumptions?: AssumptionInput, options?: Omit<CasSimplifyOptions, 'assumptions'>): string
```

<!-- END GENERATED -->

Rewrite an expression under assumptions.

## Details

- `refine(expr, assumptions?)` applies the stored or given assumptions to the expression: `abs(x)` under `x > 0` becomes `x`, and branches of a piecewise definition collapse when a condition is decided.

## Examples

### Basic Examples

```ts
refine('abs(x)', 'x > 0'); // => 'x'
```

### See Also

`[abs](../../../arithmetic/arith-dispatch/a-l/abs.md)` and assumptions: see `[assume](../a-1/assume.md)`, `[assumeAlso](../a-2/assumeAlso.md)`, `[isAlways](../i-2/isAlways.md)`
