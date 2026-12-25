# unitPrefixExactScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-table.ts)

**Surfaces:** package root

**Usage**

```ts
unitPrefixExactScale(prefix: UnitPrefix): ExactScale
```

**See Also:** [`getUnitPrefix`](../g-l/getUnitPrefix.md) · [`getUnitRow`](../g-l/getUnitRow.md) · [`namedExactScale`](../m-q/namedExactScale.md) · [`readUnitScale`](readUnitScale.md) · [`unitRowExactOffset`](unitRowExactOffset.md) · [`unitRowExactScale`](unitRowExactScale.md) · [`unitRowValue`](unitRowValue.md)
<!-- END GENERATED -->

The exact factor of one prefix, `radix^power`.

## Details

- `unitPrefixExactScale(prefix)` reads the `UnitPrefix` fields `radix` and `power` and returns the factor as an exact scale: `k` on `m` is `10^3`, and the binary `Ki` on `B` is `2^10 = 1024`.
- The result stays exact for every prefix, including the full SI range to `Q = 1e30` and the IEC binary prefixes.

## Examples

### Basic Examples

```ts
formatExactScale(unitPrefixExactScale(getUnitPrefix('m', 'k'))); // => "1000"
formatExactScale(unitPrefixExactScale(getUnitPrefix('B', 'Ki'))); // => "1024"
```

## See Also

[`getUnitPrefix`](../g-l/getUnitPrefix.md) looks the prefix up., [`unitRowExactScale`](unitRowExactScale.md) gives a unit row’s exact scale., [`powerExactScale`](../m-q/powerExactScale.md) computes the `radix^power`..
