# lyonsGroupLy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/mathieu-and-pariah-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/mathieu-and-pariah-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lyonsGroupLy(): SporadicGroupObject
```

**See Also:** [`mathieuGroupM11`](mathieuGroupM11.md) · [`mathieuGroupM12`](mathieuGroupM12.md) · [`mathieuGroupM22`](mathieuGroupM22.md) · [`mathieuGroupM23`](mathieuGroupM23.md) · [`mathieuGroupM24`](mathieuGroupM24.md) · [`mcLaughlinGroupMcL`](mcLaughlinGroupMcL.md) · [`monsterGroupM`](monsterGroupM.md) · [`oNanGroupON`](../n-r/oNanGroupON.md)
<!-- END GENERATED -->

Return the Lyons sporadic simple group Ly.

## Details

- `lyonsGroupLy()` returns the ATLAS group `Ly` of order `51,765,179,004,000,000`.
- It is a Pariah group announced by Lyons in 1972, with minimal Brauer degree 111.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
lyonsGroupLy().order; // => 51765179004000000n
lyonsGroupLy().atlasName; // => "Ly"
```

### Scope

```ts
lyonsGroupLy().generation; // => "Pariah"
lyonsGroupLy().minimalBrauerDegree; // => 111
```

## See Also

[`rudvalisGroupRu`](../n-r/rudvalisGroupRu.md) and [`oNanGroupON`](../n-r/oNanGroupON.md) for other Pariah groups.
