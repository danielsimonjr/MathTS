# oNanGroupON

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/mathieu-and-pariah-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/mathieu-and-pariah-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
oNanGroupON(): SporadicGroupObject
```

**See Also:** [`lyonsGroupLy`](../h-m/lyonsGroupLy.md) · [`mathieuGroupM11`](../h-m/mathieuGroupM11.md) · [`mathieuGroupM12`](../h-m/mathieuGroupM12.md) · [`mathieuGroupM22`](../h-m/mathieuGroupM22.md) · [`mathieuGroupM23`](../h-m/mathieuGroupM23.md) · [`mathieuGroupM24`](../h-m/mathieuGroupM24.md) · [`mcLaughlinGroupMcL`](../h-m/mcLaughlinGroupMcL.md) · [`monsterGroupM`](../h-m/monsterGroupM.md)
<!-- END GENERATED -->

Return the O'Nan sporadic simple group O'N.

## Details

- `oNanGroupON()` returns the ATLAS group `O'N` of order `460,815,505,920`.
- It is a Pariah group announced by O'Nan in 1976, with minimal Brauer degree 154.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
oNanGroupON().order; // => 460815505920n
oNanGroupON().atlasName; // => "O'N"
```

### Scope

```ts
oNanGroupON().generation; // => "Pariah"
oNanGroupON().minimalBrauerDegree; // => 154
```

## See Also

[`jankoGroupJ1`](../h-m/jankoGroupJ1.md) and [`rudvalisGroupRu`](rudvalisGroupRu.md) for other Pariah groups.
