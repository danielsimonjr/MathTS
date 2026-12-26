# lahNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
lahNumber(n: number, k: number): number
```

**See Also:** [`binomialMod`](../a-b/binomialMod.md) · [`compositionsGen`](../c-e/compositionsGen.md) · [`delannoy`](../c-e/delannoy.md) · [`eulerianNumber`](../c-e/eulerianNumber.md) · [`grayCode`](../f-h/grayCode.md) · [`integerPartitionsGen`](integerPartitionsGen.md) · [`motzkin`](../m-o/motzkin.md) · [`narayana`](../m-o/narayana.md)
<!-- END GENERATED -->

Compute a Lah number counting partitions of a set into ordered lists.

## Details

- `lahNumber(n, k)` is `C(n-1, k-1) · n!/k!`, the unsigned Lah number.
- It is 0 unless `1 <= k <= n`; `n` must be a positive safe integer.
- When `n - k > 170` the exact value exceeds the number range and `Infinity` is returned.

## Examples

### Basic Examples

```ts
lahNumber(5, 2); // => 240
lahNumber(3, 2); // => 6
```

### Scope

```ts
lahNumber(4, 2); // => 36
lahNumber(5, 5); // => 1
```

### Properties and Relations

```ts
lahNumber(3, 4); // => 0
```

## See Also

[`stirlingS1`](../r-t/stirlingS1.md) and [`stirlingS2`](../../typed/s-2/stirlingS2.md) for related set-partition coefficients and [`factorial`](../../../statistics/counting/b-s/factorial.md) for the factorials in the formula.
