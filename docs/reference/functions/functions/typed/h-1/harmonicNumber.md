# harmonicNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/additional-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/additional-sequences.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
harmonicNumber(args_0: number): number
harmonicNumber(args_0: bigint): Fraction
harmonicNumber(args_0: Fraction): Fraction
harmonicNumber(...args: unknown[]): number | Fraction
```

**See Also:** [`lucasL`](../l-4/lucasL.md) · [`partitions`](../p-1/partitions.md)
<!-- END GENERATED -->

n-th harmonic number `H(n) = 1 + 1/2 + ... + 1/n`.

## Details

- `n` — Positive integer.

## Examples

### Basic Examples

```ts
harmonicNumber(4); // => 2.083333333333333
```

## See Also

[[`partitions`](../p-1/partitions.md)](../p-1/partitions.md) counts decompositions.
