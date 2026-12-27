# motzkin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
motzkin(n: number): number
```

**See Also:** [`binomialMod`](../a-b/binomialMod.md) · [`compositionsGen`](../c-e/compositionsGen.md) · [`delannoy`](../c-e/delannoy.md) · [`eulerianNumber`](../c-e/eulerianNumber.md) · [`grayCode`](../f-h/grayCode.md) · [`integerPartitionsGen`](../i-l/integerPartitionsGen.md) · [`lahNumber`](../i-l/lahNumber.md) · [`narayana`](narayana.md)
<!-- END GENERATED -->

Compute a Motzkin number counting lattice paths with level steps.

## Details

- `motzkin(n)` counts Motzkin paths of length `n`, using up, down, and horizontal steps that never go below the axis.
- It uses the exact recurrence `M(k) = ((2k+1)M(k-1) + (3k-3)M(k-2)) / (k+2)` with bigint intermediates.
- `motzkin(0)` and `motzkin(1)` are 1; `n > 654` returns `Infinity`.

## Examples

### Basic Examples

```ts
motzkin(5); // => 21
motzkin(6); // => 51
```

### Scope

```ts
motzkin(0); // => 1
motzkin(4); // => 9
```

## See Also

[`delannoy`](../c-e/delannoy.md) for paths without the level-step restriction and [`schroder`](../r-t/schroder.md) for another path family.
