# rudvalisGroupRu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/mathieu-and-pariah-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/mathieu-and-pariah-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rudvalisGroupRu(): SporadicGroupObject
```

**See Also:** [`lyonsGroupLy`](../h-m/lyonsGroupLy.md) · [`mathieuGroupM11`](../h-m/mathieuGroupM11.md) · [`mathieuGroupM12`](../h-m/mathieuGroupM12.md) · [`mathieuGroupM22`](../h-m/mathieuGroupM22.md) · [`mathieuGroupM23`](../h-m/mathieuGroupM23.md) · [`mathieuGroupM24`](../h-m/mathieuGroupM24.md) · [`mcLaughlinGroupMcL`](../h-m/mcLaughlinGroupMcL.md) · [`monsterGroupM`](../h-m/monsterGroupM.md)
<!-- END GENERATED -->

Return the Rudvalis sporadic simple group Ru.

## Details

- `rudvalisGroupRu()` returns the ATLAS group `Ru` of order `145,926,144,000`.
- It is a Pariah group announced by Rudvalis in 1973 and acts on 4060 points through ATLAS standard generators.
- Its minimal Brauer degree is 28.

## Examples

### Basic Examples

```ts
rudvalisGroupRu().order; // => 145926144000n
rudvalisGroupRu().degree; // => 4060
```

### Scope

```ts
rudvalisGroupRu().atlasName; // => "Ru"
rudvalisGroupRu().minimalBrauerDegree; // => 28
```

## See Also

[`oNanGroupON`](oNanGroupON.md) and [`jankoGroupJ4`](../h-m/jankoGroupJ4.md) for other Pariah groups.
