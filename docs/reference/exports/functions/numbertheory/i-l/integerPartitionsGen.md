# integerPartitionsGen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
integerPartitionsGen(n: number): number[][]
```

**See Also:** [`binomialMod`](../a-b/binomialMod.md) · [`compositionsGen`](../c-e/compositionsGen.md) · [`delannoy`](../c-e/delannoy.md) · [`eulerianNumber`](../c-e/eulerianNumber.md) · [`grayCode`](../f-h/grayCode.md) · [`lahNumber`](lahNumber.md) · [`motzkin`](../m-o/motzkin.md) · [`narayana`](../m-o/narayana.md)
<!-- END GENERATED -->

List every integer partition of a non-negative integer in descending lexicographic order.

## Details

- `integerPartitionsGen(n)` returns all partitions of `n` as descending arrays of positive parts.
- The order of parts does not matter, unlike `compositionsGen`; the partitions are ordered descending lexicographically.
- `n` must be a non-negative safe integer and at most 70.

## Examples

### Basic Examples

```ts
integerPartitionsGen(4); // => [[4], [3, 1], [2, 2], [2, 1, 1], [1, 1, 1, 1]]
integerPartitionsGen(3); // => [[3], [2, 1], [1, 1, 1]]
```

### Scope

```ts
integerPartitionsGen(0); // => [[]]
integerPartitionsGen(5).length; // => 7
```

## See Also

[`compositionsGen`](../c-e/compositionsGen.md) for ordered parts, [`partitionsQ`](../p-q/partitionsQ.md) for distinct parts, and [`combinationsGen`](../c-e/combinationsGen.md) for array subsequences.
