# symbolicEqual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-15.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-15.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
symbolicEqual(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
symbolicEqual(...args: unknown[]): unknown
```

**See Also:** [`derivative`](../d-h/derivative.md) · [`rationalize`](../m-r/rationalize.md)
<!-- END GENERATED -->

Whether two expressions are symbolically equal.

## Details

- `symbolicEqual(a, b)` simplifies both trees and compares them structurally, returning `true` when the simplified shapes match; text parses first.
- The test is not an evaluation: `symbolicEqual('x^2', 'x*x')` is `true` because the rules rewrite both to the same tree, while a pair with no rule sequence connecting them returns `false`.

## Examples

### Basic Examples

```ts
symbolicEqual('x^2', 'x*x'); // => true
symbolicEqual('x^2', 'x^3'); // => false
```

## See Also

[`simplify`](simplify.md) is the rule pass this test runs on both trees, and [`derivative`](../d-h/derivative.md) is one consumer that checks its own output this way.
