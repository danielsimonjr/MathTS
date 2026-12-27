# monsterGroupM

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/mathieu-and-pariah-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/mathieu-and-pariah-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
monsterGroupM(): SporadicGroupObject
```

**See Also:** [`lyonsGroupLy`](lyonsGroupLy.md) · [`mathieuGroupM11`](mathieuGroupM11.md) · [`mathieuGroupM12`](mathieuGroupM12.md) · [`mathieuGroupM22`](mathieuGroupM22.md) · [`mathieuGroupM23`](mathieuGroupM23.md) · [`mathieuGroupM24`](mathieuGroupM24.md) · [`mcLaughlinGroupMcL`](mcLaughlinGroupMcL.md) · [`oNanGroupON`](../n-r/oNanGroupON.md)
<!-- END GENERATED -->

Return the Monster sporadic simple group M.

## Details

- `monsterGroupM()` returns the ATLAS group `M`, the Monster, of order `808,017,424,794,512,875,886,459,904,961,710,757,005,754,368,000,000,000`.
- It is a third-generation Happy Family group predicted by Fischer and constructed by Griess in 1973, with minimal Brauer degree 196882.
- The descriptor is symbolic: group algorithms that need explicit generators are not available for it.

## Examples

### Basic Examples

```ts
monsterGroupM().order; // => 808017424794512875886459904961710757005754368000000000n
monsterGroupM().atlasName; // => "M"
```

### Scope

```ts
monsterGroupM().generation; // => "3rd"
monsterGroupM().minimalBrauerDegree; // => 196882
```

## See Also

[`babyMonsterGroupB`](../a-b/babyMonsterGroupB.md) for the second-largest sporadic group and [`groupOrder`](../f-g/groupOrder.md) for the exact order field.
