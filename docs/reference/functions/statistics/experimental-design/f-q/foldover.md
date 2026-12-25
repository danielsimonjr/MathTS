# foldover

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
foldover(design: readonly (readonly number[])[], opts?: FoldoverOptions): number[][]
```

**See Also:** [`doeBlock`](../a-e/doeBlock.md) · [`ff2n`](ff2n.md) · [`fracfact`](fracfact.md) · [`fracfactgen`](fracfactgen.md) · [`fractalias`](fractalias.md) · [`fractfact`](fractfact.md) · [`fractionalFactorialDOE`](fractionalFactorialDOE.md) · [`fractionalFactorialTypes`](fractionalFactorialTypes.md)
<!-- END GENERATED -->

Augment a coded 2-level design by full or partial foldover.

## Details

- A full foldover (`columns: 'all'`) reverses every sign in the appended half and promotes a Resolution III design to Resolution IV; a single `columns: j` de-aliases every two-factor interaction of factor `j`. `addBlockColumn` marks the appended half.

## Examples

### Basic Examples

```ts
foldover([[1], [-1]]).length; // => 4
```

## See Also

{fractalias@experimental-design} shows the confounding resolved.
