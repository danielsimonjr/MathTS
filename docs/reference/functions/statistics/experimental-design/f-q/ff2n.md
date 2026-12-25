# ff2n

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
ff2n(n: number, opts?: Ff2nOptions): number[][]
```

**See Also:** [`doeBlock`](../a-e/doeBlock.md) · [`foldover`](foldover.md) · [`fracfact`](fracfact.md) · [`fracfactgen`](fracfactgen.md) · [`fractalias`](fractalias.md) · [`fractfact`](fractfact.md) · [`fractionalFactorialDOE`](fractionalFactorialDOE.md) · [`fractionalFactorialTypes`](fractionalFactorialTypes.md)
<!-- END GENERATED -->

2-level full factorial design for `n` factors (`2^n x n`).

## Details

- Rows follow the standard binary counting order (the first column is the most significant bit, the last varies fastest); values are 0 and 1 by default, or -1 and +1 with `{ coded: true }`.

## Examples

### Basic Examples

```ts
ff2n(2); // => [[0, 0], [0, 1], [1, 0], [1, 1]]
ff2n(2, { coded: true }); // => [[-1, -1], [-1, 1], [1, -1], [1, 1]]
```

## See Also

{fullfact@experimental-design} takes more than two levels; {fracfact@experimental-design} cuts the run count.
