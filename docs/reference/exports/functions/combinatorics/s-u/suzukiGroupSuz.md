# suzukiGroupSuz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/mathieu-and-pariah-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/mathieu-and-pariah-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
suzukiGroupSuz(): SporadicGroupObject
```

**See Also:** [`lyonsGroupLy`](../h-m/lyonsGroupLy.md) · [`mathieuGroupM11`](../h-m/mathieuGroupM11.md) · [`mathieuGroupM12`](../h-m/mathieuGroupM12.md) · [`mathieuGroupM22`](../h-m/mathieuGroupM22.md) · [`mathieuGroupM23`](../h-m/mathieuGroupM23.md) · [`mathieuGroupM24`](../h-m/mathieuGroupM24.md) · [`mcLaughlinGroupMcL`](../h-m/mcLaughlinGroupMcL.md) · [`monsterGroupM`](../h-m/monsterGroupM.md)
<!-- END GENERATED -->

Return the Suzuki sporadic simple group Suz.

## Details

- `suzukiGroupSuz()` returns the ATLAS group `Suz` of order `448,345,497,600`.
- It is a second-generation group announced by Suzuki in 1969 and acts on 1782 points through ATLAS standard generators.
- Its minimal Brauer degree is 64; enumerating all elements is rejected because the order exceeds the 100,000 limit.

## Examples

### Basic Examples

```ts
suzukiGroupSuz().order; // => 448345497600n
suzukiGroupSuz().degree; // => 1782
```

### Scope

```ts
suzukiGroupSuz().atlasName; // => "Suz"
suzukiGroupSuz().minimalBrauerDegree; // => 64
```

## See Also

[`mcLaughlinGroupMcL`](../h-m/mcLaughlinGroupMcL.md) and [`higmanSimsGroupHS`](../h-m/higmanSimsGroupHS.md) for other second-generation groups, and [`groupElements`](../f-g/groupElements.md) for the enumeration limit.
