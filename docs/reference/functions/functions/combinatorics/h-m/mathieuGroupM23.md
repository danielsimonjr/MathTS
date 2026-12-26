# mathieuGroupM23

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/mathieu-and-pariah-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/mathieu-and-pariah-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mathieuGroupM23(): SporadicGroupObject
```

**See Also:** [`lyonsGroupLy`](lyonsGroupLy.md) · [`mathieuGroupM11`](mathieuGroupM11.md) · [`mathieuGroupM12`](mathieuGroupM12.md) · [`mathieuGroupM22`](mathieuGroupM22.md) · [`mathieuGroupM24`](mathieuGroupM24.md) · [`mcLaughlinGroupMcL`](mcLaughlinGroupMcL.md) · [`monsterGroupM`](monsterGroupM.md) · [`oNanGroupON`](../n-r/oNanGroupON.md)
<!-- END GENERATED -->

Return the Mathieu sporadic simple group M23.

## Details

- `mathieuGroupM23()` returns the ATLAS group `M23` of order `10,200,960`.
- It is a first-generation Mathieu group from 1873 and acts on 23 points through ATLAS standard generators.
- Its one-point stabilizer is `M22` of order 443,520, and a stabilizer at 5 points inside `M24` has the same order.

## Examples

### Basic Examples

```ts
mathieuGroupM23().order; // => 10200960n
mathieuGroupM23().degree; // => 23
```

### Scope

```ts
groupOrder(groupStabilizer(mathieuGroupM24(), 0)); // => 10200960n
mathieuGroupM23().atlasName; // => "M23"
```

### Properties and Relations

```ts
mathieuGroupM23().minimalBrauerDegree; // => 11
```

## See Also

[`mathieuGroupM22`](mathieuGroupM22.md) for the one-point stabilizer and [`mathieuGroupM24`](mathieuGroupM24.md) for the next Mathieu group.
