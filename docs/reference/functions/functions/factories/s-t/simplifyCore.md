# simplifyCore

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
simplifyCore(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
simplifyCore(...args: unknown[]): unknown
```

**See Also:** [`column`](../a-c/column.md) · [`cross`](../a-c/cross.md) · [`csChol`](../a-c/csChol.md) · [`csLu`](../a-c/csLu.md) · [`csSpsolve`](../a-c/csSpsolve.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`indexFn`](../i-l/indexFn.md)
<!-- END GENERATED -->

Apply the core identity rules to an expression tree.

## Details

- `simplifyCore(expr)` rewrites the algebraic identities (`x + 0`, `0 * x`, `x^1`, the `-` of a single node, the unary minus placement), so the tree loses its redundant nodes while symbols stay symbolic.
- Text parses first, and an already-parsed `Node` passes through. The pass is the structural stage that [`simplify`](simplify.md) composes.

## Examples

### Basic Examples

```ts
simplifyCore('x + 0').toString(); // => "x"
```

## See Also

[`simplifyConstant`](simplifyConstant.md) folds the constants instead, and [`simplify`](simplify.md) applies both passes with the wider rule list.
