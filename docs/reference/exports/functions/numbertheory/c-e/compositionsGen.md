# compositionsGen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
compositionsGen(n: number): number[][]
```

**See Also:** [`binomialMod`](../a-b/binomialMod.md) · [`delannoy`](delannoy.md) · [`eulerianNumber`](eulerianNumber.md) · [`grayCode`](../f-h/grayCode.md) · [`integerPartitionsGen`](../i-l/integerPartitionsGen.md) · [`lahNumber`](../i-l/lahNumber.md) · [`motzkin`](../m-o/motzkin.md) · [`narayana`](../m-o/narayana.md)
<!-- END GENERATED -->

List every ordered composition of a non-negative integer.

## Details

- `compositionsGen(n)` returns all ordered tuples of positive integers that sum to `n`.
- For `n >= 1` there are `2^(n-1)` compositions; `n = 0` returns one empty composition.
- Unlike `integerPartitionsGen`, the order of the parts matters.

## Examples

### Basic Examples

```ts
compositionsGen(3); // => [[1, 1, 1], [1, 2], [2, 1], [3]]
compositionsGen(2); // => [[1, 1], [2]]
```

### Scope

```ts
compositionsGen(0); // => [[]]
compositionsGen(4).length; // => 8
```

## See Also

[`integerPartitionsGen`](../i-l/integerPartitionsGen.md) for order-independent partitions and [`combinationsGen`](combinationsGen.md) for subsequences of an array.
