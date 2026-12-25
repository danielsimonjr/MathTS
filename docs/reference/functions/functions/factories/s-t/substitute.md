# substitute

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-11.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-11.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
substitute(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
substitute(...args: unknown[]): unknown
```

**See Also:** [`fft`](../d-h/fft.md) · [`leafCount`](../i-l/leafCount.md) · [`resolve`](../m-r/resolve.md) · [`simplifyConstant`](simplifyConstant.md) · [`splitUnit`](splitUnit.md)
<!-- END GENERATED -->

Substitute values or sub-expressions by name in an expression.

## Details

- The signature of this export is `substitute(expr, scope)`: `expr` parses first, the scope maps symbol names to their replacements, and each replacement that is a number, a boolean or a `Node` goes in as it is, while a string replacement parses into a node.
- The resolved tree runs through constant folding before it returns, so `substitute('x^2', { x: 3 })` is the evaluated `9`, not `3^2`.
- A name the scope does not carry stays symbolic.

## Examples

### Basic Examples

```ts
substitute('x^2', { x: 3 }).toString(); // => "9"
substitute('2*x', { x: 4 }).toString(); // => "8"
```

## See Also

[`resolve`](../m-r/resolve.md) replaces every symbol from one scope in one pass without folding, and [`simplifyConstant`](simplifyConstant.md) is the folding pass this function runs.
