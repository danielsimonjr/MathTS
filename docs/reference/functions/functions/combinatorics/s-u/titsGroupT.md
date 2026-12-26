# titsGroupT

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/mathieu-and-pariah-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/mathieu-and-pariah-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
titsGroupT(): SporadicGroupObject
```

**See Also:** [`lyonsGroupLy`](../h-m/lyonsGroupLy.md) · [`mathieuGroupM11`](../h-m/mathieuGroupM11.md) · [`mathieuGroupM12`](../h-m/mathieuGroupM12.md) · [`mathieuGroupM22`](../h-m/mathieuGroupM22.md) · [`mathieuGroupM23`](../h-m/mathieuGroupM23.md) · [`mathieuGroupM24`](../h-m/mathieuGroupM24.md) · [`mcLaughlinGroupMcL`](../h-m/mcLaughlinGroupMcL.md) · [`monsterGroupM`](../h-m/monsterGroupM.md)
<!-- END GENERATED -->

Return the Tits simple group 2F4(2)'.

## Details

- `titsGroupT()` returns the ATLAS group `2F4(2)'` of order `17,971,200`.
- It is the Tits group of Lie type, announced in 1964, and acts on 1600 points through ATLAS standard generators; its `family` is `'Tits'`, not `'Sporadic'`.
- Its minimal Brauer degree is 26.

## Examples

### Basic Examples

```ts
titsGroupT().order; // => 17971200n
titsGroupT().degree; // => 1600
```

### Scope

```ts
titsGroupT().family; // => "Tits"
titsGroupT().atlasName; // => "2F4(2)'"
```

### Properties and Relations

```ts
titsGroupT().minimalBrauerDegree; // => 26
```

## See Also

[`mathieuGroupM24`](../h-m/mathieuGroupM24.md) for a sporadic group and [`groupOrder`](../f-g/groupOrder.md) for the order field.
