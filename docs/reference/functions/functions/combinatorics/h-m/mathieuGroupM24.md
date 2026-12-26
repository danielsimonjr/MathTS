# mathieuGroupM24

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/mathieu-and-pariah-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/mathieu-and-pariah-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mathieuGroupM24(): SporadicGroupObject
```

**See Also:** [`lyonsGroupLy`](lyonsGroupLy.md) · [`mathieuGroupM11`](mathieuGroupM11.md) · [`mathieuGroupM12`](mathieuGroupM12.md) · [`mathieuGroupM22`](mathieuGroupM22.md) · [`mathieuGroupM23`](mathieuGroupM23.md) · [`mcLaughlinGroupMcL`](mcLaughlinGroupMcL.md) · [`monsterGroupM`](monsterGroupM.md) · [`oNanGroupON`](../n-r/oNanGroupON.md)
<!-- END GENERATED -->

Return the Mathieu sporadic simple group M24.

## Details

- `mathieuGroupM24()` returns the ATLAS group `M24` of order `244,823,040`.
- It is a first-generation Mathieu group from 1873 and acts on 24 points through ATLAS standard generators.
- Its one-point stabilizer is `M23` of order 10,200,960.

## Examples

### Basic Examples

```ts
mathieuGroupM24().order; // => 244823040n
mathieuGroupM24().degree; // => 24
```

### Scope

```ts
groupOrder(groupStabilizer(mathieuGroupM24(), 0)); // => 10200960n
mathieuGroupM24().atlasName; // => "M24"
```

### Properties and Relations

```ts
mathieuGroupM24().minimalBrauerDegree; // => 11
```

## See Also

[`mathieuGroupM23`](mathieuGroupM23.md) for the one-point stabilizer and [`mathieuGroupM12`](mathieuGroupM12.md) for the smaller Mathieu group.
