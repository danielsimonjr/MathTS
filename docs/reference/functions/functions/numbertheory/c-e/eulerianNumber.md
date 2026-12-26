# eulerianNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
eulerianNumber(n: number, kIn: number): number
```

**See Also:** [`binomialMod`](../a-b/binomialMod.md) · [`compositionsGen`](compositionsGen.md) · [`delannoy`](delannoy.md) · [`grayCode`](../f-h/grayCode.md) · [`integerPartitionsGen`](../i-l/integerPartitionsGen.md) · [`lahNumber`](../i-l/lahNumber.md) · [`motzkin`](../m-o/motzkin.md) · [`narayana`](../m-o/narayana.md)
<!-- END GENERATED -->

Count permutations with a given number of ascents.

## Details

- `eulerianNumber(n, k)` is the Eulerian number `A(n, k)`: the number of permutations of `n` elements with exactly `k` ascents.
- It is defined for `0 <= k <= n-1` with `A(0, 0) = 1`; other `k` gives 0.
- For `n >= 1024` and `1 <= k <= n-2` the value is `Infinity`; the boundary values remain exact.

## Examples

### Basic Examples

```ts
eulerianNumber(4, 1); // => 11
eulerianNumber(5, 2); // => 66
```

### Scope

```ts
eulerianNumber(4, 2); // => 11
eulerianNumber(0, 0); // => 1
```

### Properties and Relations

```ts
eulerianNumber(1024, 1); // => Infinity
eulerianNumber(1024, 0); // => 1
```

## See Also

[`stirlingS1`](../r-t/stirlingS1.md) for another permutation statistic and [`permutationsGen`](../p-q/permutationsGen.md) for enumerating permutations.
