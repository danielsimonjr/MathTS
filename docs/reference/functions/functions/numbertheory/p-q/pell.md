# pell

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
pell(n: number): number
```

**See Also:** [`binomialMod`](../a-b/binomialMod.md) · [`compositionsGen`](../c-e/compositionsGen.md) · [`delannoy`](../c-e/delannoy.md) · [`eulerianNumber`](../c-e/eulerianNumber.md) · [`grayCode`](../f-h/grayCode.md) · [`integerPartitionsGen`](../i-l/integerPartitionsGen.md) · [`lahNumber`](../i-l/lahNumber.md) · [`motzkin`](../m-o/motzkin.md)
<!-- END GENERATED -->

Compute a Pell number from its two-term recurrence.

## Details

- `pell(n)` returns `P(n)` with `P(0) = 0`, `P(1) = 1`, and `P(n) = 2P(n-1) + P(n-2)`.
- It iterates with bigint intermediates and converts to number, so `n > 806` returns `Infinity`.
- `n` must be a non-negative safe integer.

## Examples

### Basic Examples

```ts
pell(5); // => 29
pell(6); // => 70
```

### Scope

```ts
pell(0); // => 0
pell(1); // => 1
```

### Properties and Relations

```ts
pell(10); // => 2378
```

## See Also

[`pellSolve`](pellSolve.md) for the related Pell equation and [`tribonacci`](../r-t/tribonacci.md) for a three-term recurrence.
