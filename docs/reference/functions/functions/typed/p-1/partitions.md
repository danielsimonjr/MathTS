# partitions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/additional-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/additional-sequences.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
partitions(args_0: number): number
partitions(args_0: bigint): bigint
partitions(args_0: Fraction): Fraction
partitions(...args: unknown[]): number | bigint | Fraction
```

**See Also:** [`harmonicNumber`](../h-1/harmonicNumber.md) · [`lucasL`](../l-4/lucasL.md)
<!-- END GENERATED -->

Number of partitions of `n` into positive parts.

## Details

- `n` — Non-negative integer.

## Examples

### Basic Examples

```ts
partitions(5); // => 7
```

## See Also

[`bellNumbers`](../b-1/bellNumbers.md) and [`stirlingS2`](../s-2/stirlingS2.md) count set and block structures.
