# schroder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
schroder(n: number): number
```

**See Also:** [`binomialMod`](../a-b/binomialMod.md) · [`compositionsGen`](../c-e/compositionsGen.md) · [`delannoy`](../c-e/delannoy.md) · [`eulerianNumber`](../c-e/eulerianNumber.md) · [`grayCode`](../f-h/grayCode.md) · [`integerPartitionsGen`](../i-l/integerPartitionsGen.md) · [`lahNumber`](../i-l/lahNumber.md) · [`motzkin`](../m-o/motzkin.md)
<!-- END GENERATED -->

Compute a large Schröder number.

## Details

- `schroder(n)` returns the `n`-th large Schröder number `1, 2, 6, 22, 90, ...`.
- It iterates the exact recurrence with bigint intermediates; `n > 407` returns `Infinity`.
- `n` must be a non-negative safe integer.

## Examples

### Basic Examples

```ts
schroder(4); // => 90
schroder(2); // => 6
```

### Scope

```ts
schroder(0); // => 1
schroder(1); // => 2
```

### Properties and Relations

```ts
schroder(5); // => 394
```

## See Also

[`motzkin`](../m-o/motzkin.md) and [`delannoy`](../c-e/delannoy.md) for related lattice-path counts.
