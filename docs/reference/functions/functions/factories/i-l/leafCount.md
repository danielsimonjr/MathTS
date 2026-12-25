# leafCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-11.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-11.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
leafCount(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
leafCount(...args: unknown[]): unknown
```

**See Also:** [`fft`](../d-h/fft.md) · [`resolve`](../m-r/resolve.md) · [`simplifyConstant`](../s-t/simplifyConstant.md) · [`splitUnit`](../s-t/splitUnit.md) · [`substitute`](../s-t/substitute.md)
<!-- END GENERATED -->

Number of leaves (data nodes) in an expression tree.

## Details

- `leafCount(expr)` counts the symbols, numbers and constants of the parsed tree of `expr`; internal nodes never count.
- The input may be a string (parsed first) or an already-parsed `Node`.

## Examples

### Basic Examples

```ts
leafCount(parse('x^2 + 3*x')); // => 4
```

## See Also

[`simplify`](../s-t/simplify.md) reduces the tree this count measures, and [`derivative`](../d-h/derivative.md) grows it.
