# mathieuGroupM22

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/mathieu-and-pariah-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/mathieu-and-pariah-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mathieuGroupM22(): SporadicGroupObject
```

**See Also:** [`lyonsGroupLy`](lyonsGroupLy.md) · [`mathieuGroupM11`](mathieuGroupM11.md) · [`mathieuGroupM12`](mathieuGroupM12.md) · [`mathieuGroupM23`](mathieuGroupM23.md) · [`mathieuGroupM24`](mathieuGroupM24.md) · [`mcLaughlinGroupMcL`](mcLaughlinGroupMcL.md) · [`monsterGroupM`](monsterGroupM.md) · [`oNanGroupON`](../n-r/oNanGroupON.md)
<!-- END GENERATED -->

Return the Mathieu sporadic simple group M22.

## Details

- `mathieuGroupM22()` returns the ATLAS group `M22` of order `443,520`.
- It is a first-generation Mathieu group from 1873 and acts on 22 points through ATLAS standard generators.
- Its one-point stabilizer is a group of order 20,160, and it appears as a stabilizer inside `M23`.

## Examples

### Basic Examples

```ts
mathieuGroupM22().order; // => 443520n
mathieuGroupM22().degree; // => 22
```

### Scope

```ts
groupOrder(groupStabilizer(mathieuGroupM23(), 5)); // => 443520n
mathieuGroupM22().atlasName; // => "M22"
```

### Properties and Relations

```ts
mathieuGroupM22().minimalBrauerDegree; // => 10
```

## See Also

[`mathieuGroupM23`](mathieuGroupM23.md) for the group that contains it as a stabilizer and [`mathieuGroupM12`](mathieuGroupM12.md) for the smaller Mathieu group.
