# mathieuGroupM11

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/mathieu-and-pariah-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/mathieu-and-pariah-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mathieuGroupM11(): SporadicGroupObject
```

**See Also:** [`lyonsGroupLy`](lyonsGroupLy.md) · [`mathieuGroupM12`](mathieuGroupM12.md) · [`mathieuGroupM22`](mathieuGroupM22.md) · [`mathieuGroupM23`](mathieuGroupM23.md) · [`mathieuGroupM24`](mathieuGroupM24.md) · [`mcLaughlinGroupMcL`](mcLaughlinGroupMcL.md) · [`monsterGroupM`](monsterGroupM.md) · [`oNanGroupON`](../n-r/oNanGroupON.md)
<!-- END GENERATED -->

Return the Mathieu sporadic simple group M11.

## Details

- `mathieuGroupM11()` returns the ATLAS group `M11` of order `7,920`.
- It is a first-generation Mathieu group from 1861 and acts on 11 points through ATLAS standard generators.
- The point stabilizer of `M11` has order 720, and the three-point stabilizer has order 8.

## Examples

### Basic Examples

```ts
mathieuGroupM11().order; // => 7920n
mathieuGroupM11().degree; // => 11
```

### Scope

```ts
groupOrder(groupStabilizer(mathieuGroupM11(), [0, 1, 2])); // => 8n
mathieuGroupM11().atlasName; // => "M11"
```

### Properties and Relations

```ts
mathieuGroupM11().minimalBrauerDegree; // => 5
```

## See Also

[`mathieuGroupM12`](mathieuGroupM12.md) for the next Mathieu group and [`groupStabilizer`](../f-g/groupStabilizer.md) for the stabilizer chain.
