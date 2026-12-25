# quickscreen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
quickscreen(numFactors: number, opts?: QuickScreenOptions): number[][]
```

**See Also:** [`doeBlock`](../a-e/doeBlock.md) · [`ff2n`](ff2n.md) · [`foldover`](foldover.md) · [`fracfact`](fracfact.md) · [`fracfactgen`](fracfactgen.md) · [`fractalias`](fractalias.md) · [`fractfact`](fractfact.md) · [`fractionalFactorialDOE`](fractionalFactorialDOE.md)
<!-- END GENERATED -->

Minimal-run 2-level Plackett-Burman screening design with replicates, center points and randomization.

## Details

- `quickscreen(numFactors, opts?)` wraps `plackettburman` with natural `bounds`, replicate counts, center points and a `randomize` pass.

## Examples

### Basic Examples

```ts
quickscreen(3).length; // => 4
```

## See Also

[`plackettburman`](plackettburman.md) is the plain form; [`addReplicates`](../a-e/addReplicates.md) replicates any design.
