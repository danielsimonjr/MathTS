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

- The integer `n` must be between 1 and 20. Each additional factor doubles the number of runs.
- Rows follow the standard binary counting order (the first column is the most significant bit, the last varies fastest); values are 0 and 1 by default, or -1 and +1 with `{ coded: true }`.

## Examples

### Basic Examples

```ts
ff2n(2); // => [[0, 0], [0, 1], [1, 0], [1, 1]]
ff2n(2, { coded: true }); // => [[-1, -1], [-1, 1], [1, -1], [1, 1]]
```

### Applications

Translate the binary levels to a temperature of 80 or 100 degrees and a duration of 5 or 10 minutes for each run.

```ts
ff2n(2).map(([heat, time]) => [80 + 20 * heat, 5 + 5 * time]); // => [[80, 5], [80, 10], [100, 5], [100, 10]]
```

## See Also

[`fullfact`](fullfact.md) takes more than two levels; [`fracfact`](fracfact.md) cuts the run count.
