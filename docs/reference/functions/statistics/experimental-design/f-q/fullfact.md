# fullfact

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
fullfact(levels: readonly number[], opts?: FullFactOptions): number[][]
```

**See Also:** [`doeBlock`](../a-e/doeBlock.md) · [`ff2n`](ff2n.md) · [`foldover`](foldover.md) · [`fracfact`](fracfact.md) · [`fracfactgen`](fracfactgen.md) · [`fractalias`](fractalias.md) · [`fractfact`](fractfact.md) · [`fractionalFactorialDOE`](fractionalFactorialDOE.md)
<!-- END GENERATED -->

Full factorial design with the given level counts (MATLAB `fullfact`).

## Details

- The rows carry 1-based levels with the first factor varying fastest; `{ coded: true }` maps the levels to [-1, 1]. The total must stay within 1,000,000 runs.

## Examples

### Basic Examples

```ts
fullfact([2, 3]); // => [[1, 1], [2, 1], [1, 2], [2, 2], [1, 3], [2, 3]]
```

## See Also

{ff2n@experimental-design} is the 2-level case; {fullFactorialDOE@experimental-design} labels the runs.
