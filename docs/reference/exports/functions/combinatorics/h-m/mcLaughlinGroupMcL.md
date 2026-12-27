# mcLaughlinGroupMcL

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/mathieu-and-pariah-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/mathieu-and-pariah-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mcLaughlinGroupMcL(): SporadicGroupObject
```

**See Also:** [`lyonsGroupLy`](lyonsGroupLy.md) · [`mathieuGroupM11`](mathieuGroupM11.md) · [`mathieuGroupM12`](mathieuGroupM12.md) · [`mathieuGroupM22`](mathieuGroupM22.md) · [`mathieuGroupM23`](mathieuGroupM23.md) · [`mathieuGroupM24`](mathieuGroupM24.md) · [`monsterGroupM`](monsterGroupM.md) · [`oNanGroupON`](../n-r/oNanGroupON.md)
<!-- END GENERATED -->

Return the McLaughlin sporadic simple group McL.

## Details

- `mcLaughlinGroupMcL()` returns the ATLAS group `McL` of order `898,128,000`.
- It is a second-generation group announced by McLaughlin in 1969 and acts on 275 points through ATLAS standard generators.
- Its one-point stabilizer has order 3,265,920.

## Examples

### Basic Examples

```ts
mcLaughlinGroupMcL().order; // => 898128000n
mcLaughlinGroupMcL().degree; // => 275
```

### Scope

```ts
groupOrder(groupStabilizer(mcLaughlinGroupMcL(), 0)); // => 3265920n
mcLaughlinGroupMcL().atlasName; // => "McL"
```

### Properties and Relations

```ts
mcLaughlinGroupMcL().minimalBrauerDegree; // => 21
```

## See Also

[`higmanSimsGroupHS`](higmanSimsGroupHS.md) and [`suzukiGroupSuz`](../s-u/suzukiGroupSuz.md) for other second-generation groups.
