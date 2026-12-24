# haradaNortonGroupHN

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/sporadic-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/sporadic-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
haradaNortonGroupHN(): SporadicGroupObject
```

**See Also:** [`babyMonsterGroupB`](../a-b/babyMonsterGroupB.md) · [`conwayGroupCo1`](../c-e/conwayGroupCo1.md) · [`conwayGroupCo2`](../c-e/conwayGroupCo2.md) · [`conwayGroupCo3`](../c-e/conwayGroupCo3.md) · [`fischerGroupFi22`](../f-g/fischerGroupFi22.md) · [`fischerGroupFi23`](../f-g/fischerGroupFi23.md) · [`fischerGroupFi24Prime`](../f-g/fischerGroupFi24Prime.md) · [`heldGroupHe`](heldGroupHe.md)
<!-- END GENERATED -->

Return the Harada–Norton sporadic simple group HN.

## Details

- `haradaNortonGroupHN()` returns the ATLAS group `HN`, also written `F_5`, of order `273,030,912,000,000`.
- It is a third-generation Happy Family group announced by Harada and Norton in 1976, with minimal Brauer degree 132.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
haradaNortonGroupHN().order; // => 273030912000000n
haradaNortonGroupHN().atlasName; // => "HN"
```

### Scope

```ts
haradaNortonGroupHN().generation; // => "3rd"
haradaNortonGroupHN().year; // => 1976
```

## See Also

[`heldGroupHe`](heldGroupHe.md) and [`thompsonGroupTh`](../s-u/thompsonGroupTh.md) for other third-generation groups.
