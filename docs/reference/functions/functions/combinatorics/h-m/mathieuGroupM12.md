# mathieuGroupM12

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/mathieu-and-pariah-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/mathieu-and-pariah-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mathieuGroupM12(): SporadicGroupObject
```

**See Also:** [`lyonsGroupLy`](lyonsGroupLy.md) · [`mathieuGroupM11`](mathieuGroupM11.md) · [`mathieuGroupM22`](mathieuGroupM22.md) · [`mathieuGroupM23`](mathieuGroupM23.md) · [`mathieuGroupM24`](mathieuGroupM24.md) · [`mcLaughlinGroupMcL`](mcLaughlinGroupMcL.md) · [`monsterGroupM`](monsterGroupM.md) · [`oNanGroupON`](../n-r/oNanGroupON.md)
<!-- END GENERATED -->

Return the Mathieu sporadic simple group M12.

## Details

- `mathieuGroupM12()` returns the ATLAS group `M12` of order `95,040`.
- It is a first-generation Mathieu group from 1861 and acts on 12 points through ATLAS standard generators.
- Its one-point stabilizer is `M11`, of order 7,920.

## Examples

### Basic Examples

```ts
mathieuGroupM12().order; // => 95040n
mathieuGroupM12().degree; // => 12
```

### Scope

```ts
groupOrder(groupStabilizer(mathieuGroupM12(), 0)); // => 7920n
mathieuGroupM12().atlasName; // => "M12"
```

### Properties and Relations

```ts
mathieuGroupM12().minimalBrauerDegree; // => 10
```

## See Also

[`mathieuGroupM11`](mathieuGroupM11.md) for the one-point stabilizer and [`mathieuGroupM22`](mathieuGroupM22.md) for the next Mathieu group.
