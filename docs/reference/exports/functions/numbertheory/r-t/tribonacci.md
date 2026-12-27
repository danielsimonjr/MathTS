# tribonacci

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
tribonacci(n: number): number
```

**See Also:** [`binomialMod`](../a-b/binomialMod.md) · [`compositionsGen`](../c-e/compositionsGen.md) · [`delannoy`](../c-e/delannoy.md) · [`eulerianNumber`](../c-e/eulerianNumber.md) · [`grayCode`](../f-h/grayCode.md) · [`integerPartitionsGen`](../i-l/integerPartitionsGen.md) · [`lahNumber`](../i-l/lahNumber.md) · [`motzkin`](../m-o/motzkin.md)
<!-- END GENERATED -->

Compute a Tribonacci number from a three-term recurrence.

## Details

- `tribonacci(n)` has `T(0) = 0`, `T(1) = 0`, `T(2) = 1`, and `T(n) = T(n-1) + T(n-2) + T(n-3)`.
- It iterates with bigint intermediates and returns a number; `n > 1167` returns `Infinity`.
- `n` must be a non-negative safe integer.

## Examples

### Basic Examples

```ts
tribonacci(8); // => 24
tribonacci(2); // => 1
```

### Scope

```ts
tribonacci(0); // => 0
tribonacci(1); // => 0
```

### Properties and Relations

```ts
tribonacci(10); // => 81
```

## See Also

[`pell`](../p-q/pell.md) for a two-term recurrence and [`Fibonorial`](../f-h/Fibonorial.md) for products of Fibonacci numbers.
