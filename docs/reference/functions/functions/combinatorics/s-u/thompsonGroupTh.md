# thompsonGroupTh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/mathieu-and-pariah-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/mathieu-and-pariah-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
thompsonGroupTh(): SporadicGroupObject
```

**See Also:** [`lyonsGroupLy`](../h-m/lyonsGroupLy.md) · [`mathieuGroupM11`](../h-m/mathieuGroupM11.md) · [`mathieuGroupM12`](../h-m/mathieuGroupM12.md) · [`mathieuGroupM22`](../h-m/mathieuGroupM22.md) · [`mathieuGroupM23`](../h-m/mathieuGroupM23.md) · [`mathieuGroupM24`](../h-m/mathieuGroupM24.md) · [`mcLaughlinGroupMcL`](../h-m/mcLaughlinGroupMcL.md) · [`monsterGroupM`](../h-m/monsterGroupM.md)
<!-- END GENERATED -->

Return the Thompson sporadic simple group Th.

## Details

- `thompsonGroupTh()` returns the ATLAS group `Th` of order `90,745,943,887,872,000`.
- It is a third-generation Happy Family group announced by Thompson in 1976, with minimal Brauer degree 248.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
thompsonGroupTh().order; // => 90745943887872000n
thompsonGroupTh().atlasName; // => "Th"
```

### Scope

```ts
thompsonGroupTh().generation; // => "3rd"
thompsonGroupTh().minimalBrauerDegree; // => 248
```

## See Also

[`haradaNortonGroupHN`](../h-m/haradaNortonGroupHN.md) and [`heldGroupHe`](../h-m/heldGroupHe.md) for other third-generation groups.
