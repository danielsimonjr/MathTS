# narayana

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
narayana(n: number, k: number): number
```

**See Also:** [`binomialMod`](../a-b/binomialMod.md) · [`compositionsGen`](../c-e/compositionsGen.md) · [`delannoy`](../c-e/delannoy.md) · [`eulerianNumber`](../c-e/eulerianNumber.md) · [`grayCode`](../f-h/grayCode.md) · [`integerPartitionsGen`](../i-l/integerPartitionsGen.md) · [`lahNumber`](../i-l/lahNumber.md) · [`motzkin`](motzkin.md)
<!-- END GENERATED -->

Compute a Narayana number refining the Catalan numbers.

## Details

- `narayana(n, k)` is `(1/n) · C(n,k) · C(n,k-1)`, defined for `1 <= k <= n` and 0 outside that range.
- For fixed `n`, the sum over `k` is the Catalan number `C_n`; the sequence is symmetric under `k -> n + 1 - k`.
- When `min(k, n + 1 - k) >= 262` the result is `Infinity`.

## Examples

### Basic Examples

```ts
narayana(5, 2); // => 10
narayana(4, 2); // => 6
```

### Scope

```ts
narayana(1, 1); // => 1
narayana(5, 4); // => 10
```

### Properties and Relations

```ts
narayana(3, 0); // => 0
```

## See Also

[`catalan`](../../typed/c-1/catalan.md) for the row sum, `binomial` for the factors, and [`eulerianNumber`](../c-e/eulerianNumber.md) for another refined count.
