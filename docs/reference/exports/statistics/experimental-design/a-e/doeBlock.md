# doeBlock

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
doeBlock(design: readonly (readonly number[])[], numBlocksOrGenerators: number | string | readonly string[], opts?: DoeBlockOptions): DoeBlockResult
```

**See Also:** [`ff2n`](../f-q/ff2n.md) · [`foldover`](../f-q/foldover.md) · [`fracfact`](../f-q/fracfact.md) · [`fracfactgen`](../f-q/fracfactgen.md) · [`fractalias`](../f-q/fractalias.md) · [`fractfact`](../f-q/fractfact.md) · [`fractionalFactorialDOE`](../f-q/fractionalFactorialDOE.md) · [`fractionalFactorialTypes`](../f-q/fractionalFactorialTypes.md)
<!-- END GENERATED -->

Partition a 2-level design into power-of-2 blocks by confounding interactions.

## Details

- `doeBlock(design, numBlocksOrGenerators, opts?)` takes the number of blocks or explicit generators ('ab', ['ab', 'cd']); the result carries the blocked `design`, the `blocks` labels, the `generators`, the `confoundedEffects` and `numBlocks`.

## Examples

### Basic Examples

```ts
doeBlock(ff2n(3, { coded: true }), 2).blocks; // => [1, 2, 2, 1, 2, 1, 1, 2]
```

## See Also

[`randomizeRunOrder`](../r-w/randomizeRunOrder.md) shuffles within the blocks.
